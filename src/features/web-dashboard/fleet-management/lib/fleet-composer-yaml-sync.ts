import { LineCounter, parseDocument, stringify as stringifyYaml } from 'yaml';
import type {
  FleetComposerGraph,
  FleetComposerNode,
  FleetComposerPipeline,
  FleetComposerSignal,
} from '@/types/fleet-config';
import { FLEET_COMPOSER_SIGNALS } from './fleet-composer-constants';
import { getNodeKey, getPipelineId } from './fleet-composer-graph';
import { FLEET_COMPOSER_SCHEMA_VERSION } from './fleet-constants';
import type { FleetYamlSyntaxError } from './fleet-yaml-ast';

export interface FleetPreservedRawBlocks {
  extensions?: Record<string, unknown>;
  connectors?: Record<string, unknown>;
  serviceExtensions?: string[];
  serviceTelemetry?: Record<string, unknown>;
  extraPipelines?: Record<string, unknown>;
}

export type FleetComposerYamlSyncOutcome =
  | {
      ok: true;
      data: {
        graph: FleetComposerGraph;
        preservedRawBlocks: FleetPreservedRawBlocks;
      };
    }
  | { ok: false; error: string; syntaxErrors: FleetYamlSyntaxError[] };

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function splitComponentKey(key: string): { type: string; name?: string } {
  const slashIndex = key.indexOf('/');
  if (slashIndex <= 0) {
    return { type: key };
  }
  const type = key.slice(0, slashIndex).trim();
  const name = key.slice(slashIndex + 1).trim();
  return name ? { type, name } : { type };
}

function parseNodesSection(section: unknown): FleetComposerNode[] {
  if (!isPlainRecord(section)) {
    return [];
  }
  return Object.entries(section).map(([key, value]) => {
    const { type, name } = splitComponentKey(key);
    return {
      type,
      ...(name ? { name } : {}),
      config: isPlainRecord(value) ? value : {},
    };
  });
}

function serializeNodesSection(
  nodes: readonly FleetComposerNode[]
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const node of nodes) {
    result[getNodeKey(node)] = node.config ?? {};
  }
  return result;
}

function readStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(
    (item): item is string => typeof item === 'string' && item.trim().length > 0
  );
}

function parsePipelineKey(
  rawKey: string
): { signal: FleetComposerSignal; name?: string } | null {
  const trimmed = rawKey.trim();
  const slashIndex = trimmed.indexOf('/');
  const base = (
    slashIndex === -1 ? trimmed : trimmed.slice(0, slashIndex)
  ).toLowerCase() as FleetComposerSignal;
  if (!FLEET_COMPOSER_SIGNALS.includes(base)) {
    return null;
  }
  if (slashIndex === -1) {
    return { signal: base };
  }
  const name = trimmed.slice(slashIndex + 1).trim();
  if (!name || !/^[A-Za-z0-9._-]+$/.test(name)) {
    return null;
  }
  return { signal: base, name };
}

export function hasPreservedRawBlocks(
  blocks?: FleetPreservedRawBlocks
): boolean {
  if (!blocks) {
    return false;
  }
  return (
    Object.keys(blocks.extensions ?? {}).length > 0 ||
    Object.keys(blocks.connectors ?? {}).length > 0 ||
    (blocks.serviceExtensions?.length ?? 0) > 0 ||
    Object.keys(blocks.serviceTelemetry ?? {}).length > 0 ||
    Object.keys(blocks.extraPipelines ?? {}).length > 0
  );
}

export function describePreservedRawBlocks(
  blocks?: FleetPreservedRawBlocks
): string[] {
  if (!blocks) {
    return [];
  }
  const items: string[] = [];
  const extKeys = Object.keys(blocks.extensions ?? {});
  if (extKeys.length > 0) {
    items.push(`Extensions: ${extKeys.join(', ')}`);
  }
  const connKeys = Object.keys(blocks.connectors ?? {});
  if (connKeys.length > 0) {
    items.push(`Connectors: ${connKeys.join(', ')}`);
  }
  const svcExt = blocks.serviceExtensions ?? [];
  if (svcExt.length > 0) {
    items.push(`Service extensions: ${svcExt.join(', ')}`);
  }
  const extraPipeKeys = Object.keys(blocks.extraPipelines ?? {});
  if (extraPipeKeys.length > 0) {
    items.push(`Custom pipelines: ${extraPipeKeys.join(', ')}`);
  }
  if (Object.keys(blocks.serviceTelemetry ?? {}).length > 0) {
    items.push('Service telemetry');
  }
  return items;
}

/**
 * Serializes a Composer graph + preserved Raw-only blocks into normalized OTel YAML.
 * Uses canonical `<signal>/<name>` pipeline keys so multiple bundled pipelines never collide.
 */
export function serializeComposerToYaml(
  graph: FleetComposerGraph,
  preserved?: FleetPreservedRawBlocks
): string {
  const root: Record<string, unknown> = {};

  const mergedExtensions: Record<string, unknown> = {
    ...(graph.extensions?.length
      ? serializeNodesSection(graph.extensions)
      : {}),
    ...(preserved?.extensions ?? {}),
  };
  if (Object.keys(mergedExtensions).length > 0) {
    root.extensions = mergedExtensions;
  }
  if (graph.receivers.length > 0) {
    root.receivers = serializeNodesSection(graph.receivers);
  }
  if ((graph.processors?.length ?? 0) > 0) {
    root.processors = serializeNodesSection(graph.processors ?? []);
  }
  if (graph.exporters.length > 0) {
    root.exporters = serializeNodesSection(graph.exporters);
  }
  if (preserved?.connectors && Object.keys(preserved.connectors).length > 0) {
    root.connectors = preserved.connectors;
  }

  const pipelinesRecord: Record<string, unknown> = {};
  for (const pipeline of graph.pipelines) {
    pipelinesRecord[getPipelineId(pipeline)] = {
      receivers: pipeline.receivers,
      ...(pipeline.processors?.length
        ? { processors: pipeline.processors }
        : {}),
      exporters: pipeline.exporters,
    };
  }
  if (preserved?.extraPipelines) {
    for (const [key, val] of Object.entries(preserved.extraPipelines)) {
      if (!(key in pipelinesRecord)) {
        pipelinesRecord[key] = val;
      }
    }
  }

  const serviceExtensions = Array.from(
    new Set([
      ...(graph.extensions?.map(getNodeKey) ?? []),
      ...(preserved?.serviceExtensions ?? []),
    ])
  );
  const serviceObj: Record<string, unknown> = {};
  if (serviceExtensions.length > 0) {
    serviceObj.extensions = serviceExtensions;
  }
  if (Object.keys(pipelinesRecord).length > 0) {
    serviceObj.pipelines = pipelinesRecord;
  }
  if (
    preserved?.serviceTelemetry &&
    Object.keys(preserved.serviceTelemetry).length > 0
  ) {
    serviceObj.telemetry = preserved.serviceTelemetry;
  }
  if (Object.keys(serviceObj).length > 0) {
    root.service = serviceObj;
  }

  if (Object.keys(root).length === 0) {
    return '';
  }

  return stringifyYaml(root, { indent: 2 });
}

/**
 * Parses OTel YAML into a Visual Composer graph while preserving Raw-only sections
 * (`connectors`, `service.telemetry`, undeclared `service.extensions`, invalid pipelines).
 * Standard `extensions` and named pipelines (`metrics/<name>`) map directly into `graph`.
 */
export function parseYamlForComposerSync(
  rawYaml: string
): FleetComposerYamlSyncOutcome {
  const normalized = rawYaml.replace(/\r\n/g, '\n');
  const lineCounter = new LineCounter();
  const doc = parseDocument(normalized, { lineCounter });

  if (doc.errors.length > 0) {
    const syntaxErrors: FleetYamlSyntaxError[] = doc.errors.map((err) => {
      const start = Array.isArray(err.pos) ? err.pos[0] : 0;
      const pos = lineCounter.linePos(Math.max(0, start));
      return {
        line: pos.line || 1,
        col: pos.col || 1,
        message: err.message.split('\n')[0]?.trim() || 'YAML syntax error',
      };
    });
    return {
      ok: false,
      error: syntaxErrors[0]?.message ?? 'YAML syntax error.',
      syntaxErrors,
    };
  }

  const parsed = doc.toJS();
  if (!isPlainRecord(parsed)) {
    return {
      ok: false,
      error: 'YAML root must be a key-value mapping.',
      syntaxErrors: [],
    };
  }

  const preservedRawBlocks: FleetPreservedRawBlocks = {};
  if (
    isPlainRecord(parsed.connectors) &&
    Object.keys(parsed.connectors).length > 0
  ) {
    preservedRawBlocks.connectors = parsed.connectors;
  }

  const extensions = parseNodesSection(parsed.extensions);
  const declaredExtKeys = new Set(extensions.map(getNodeKey));
  const receivers = parseNodesSection(parsed.receivers);
  const processors = parseNodesSection(parsed.processors);
  const exporters = parseNodesSection(parsed.exporters);

  const pipelines: FleetComposerPipeline[] = [];
  const usedPipelineIds = new Set<string>();
  const extraPipelines: Record<string, unknown> = {};

  if (isPlainRecord(parsed.service)) {
    const svcExt = readStringArray(parsed.service.extensions);
    const extraSvcExt = svcExt.filter((extKey) => !declaredExtKeys.has(extKey));
    if (extraSvcExt.length > 0) {
      preservedRawBlocks.serviceExtensions = extraSvcExt;
    }
    if (
      isPlainRecord(parsed.service.telemetry) &&
      Object.keys(parsed.service.telemetry).length > 0
    ) {
      preservedRawBlocks.serviceTelemetry = parsed.service.telemetry;
    }
    if (isPlainRecord(parsed.service.pipelines)) {
      for (const [pipelineKey, pipelineDef] of Object.entries(
        parsed.service.pipelines
      )) {
        const parsedKey = parsePipelineKey(pipelineKey);
        if (!parsedKey || !isPlainRecord(pipelineDef)) {
          extraPipelines[pipelineKey] = pipelineDef;
          continue;
        }
        const id = parsedKey.name
          ? `${parsedKey.signal}/${parsedKey.name}`
          : parsedKey.signal;
        if (usedPipelineIds.has(id)) {
          extraPipelines[pipelineKey] = pipelineDef;
          continue;
        }
        usedPipelineIds.add(id);
        pipelines.push({
          signal: parsedKey.signal,
          ...(parsedKey.name ? { name: parsedKey.name } : {}),
          receivers: readStringArray(pipelineDef.receivers),
          processors: readStringArray(pipelineDef.processors),
          exporters: readStringArray(pipelineDef.exporters),
        });
      }
    }
  }

  if (Object.keys(extraPipelines).length > 0) {
    preservedRawBlocks.extraPipelines = extraPipelines;
  }

  return {
    ok: true,
    data: {
      graph: {
        schema_version: FLEET_COMPOSER_SCHEMA_VERSION,
        ...(extensions.length > 0 ? { extensions } : {}),
        receivers,
        processors,
        exporters,
        pipelines,
      },
      preservedRawBlocks,
    },
  };
}
