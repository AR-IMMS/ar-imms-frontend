import type {
  FleetCatalogComponent,
  FleetComponentKind,
  FleetComponentRef,
  FleetComposerGraph,
  FleetComposerNode,
  FleetConfigurationPlatform,
  FleetPlatform,
} from '@/types/fleet-config';
import { FLEET_COMPOSER_SCHEMA_VERSION } from './fleet-constants';
import { parseConfigPipelineGraph } from './fleet-pipeline-graph-parser';

export type ConfigBuilderMode = 'templates' | 'visual' | 'yaml';

export interface PlatformCompatibilityIssue {
  kind: FleetComponentKind;
  type: string;
  supportedPlatforms: FleetPlatform[];
}

export interface PlatformCompatibilityResult {
  compatible: boolean;
  incompatible: PlatformCompatibilityIssue[];
  checkedCount: number;
}

const ENV_REF_REGEX = /\$\{(?:env:)?([A-Z][A-Z0-9_]*)\}/g;
const MAX_SUMMARY_LINES = 2;
const MAX_SUMMARY_VALUE_CHARS = 30;

const PREFERRED_SUMMARY_KEYS: readonly string[] = [
  'collection_interval',
  'scrape_interval',
  'interval',
  'limit_mib',
  'spike_limit_mib',
  'timeout',
  'send_batch_size',
  'endpoint',
  'encoding',
  'channel',
  'detectors',
  'units',
  'include',
  'protocols',
];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function truncateValue(raw: string): string {
  if (raw.length <= MAX_SUMMARY_VALUE_CHARS) {
    return raw;
  }
  return `${raw.slice(0, MAX_SUMMARY_VALUE_CHARS - 1)}…`;
}

function formatSummaryValue(key: string, value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? truncateValue(trimmed) : null;
  }
  if (typeof value === 'number') {
    if (key === 'limit_mib' || key === 'spike_limit_mib') {
      return `${value} MiB`;
    }
    return String(value);
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  if (Array.isArray(value)) {
    const scalars = value
      .filter(
        (item) =>
          typeof item === 'string' ||
          typeof item === 'number' ||
          typeof item === 'boolean'
      )
      .map((item) => String(item).trim())
      .filter(Boolean);
    return scalars.length > 0 ? truncateValue(scalars.join(', ')) : null;
  }
  if (isPlainRecord(value) && key === 'protocols') {
    const keys = Object.keys(value);
    return keys.length > 0 ? truncateValue(keys.join(', ')) : null;
  }
  return null;
}

/** Formats up to two concise key/value summary lines for a visual node card. */
export function formatComposerNodeSummaryLines(
  config?: Record<string, unknown>
): string[] {
  if (!config) {
    return [];
  }
  const lines: string[] = [];
  const usedKeys = new Set<string>();

  for (const preferred of PREFERRED_SUMMARY_KEYS) {
    if (lines.length >= MAX_SUMMARY_LINES) {
      break;
    }
    if (!(preferred in config)) {
      continue;
    }
    const formatted = formatSummaryValue(preferred, config[preferred]);
    if (formatted) {
      lines.push(`${preferred}: ${formatted}`);
      usedKeys.add(preferred);
    }
  }

  if (lines.length < MAX_SUMMARY_LINES) {
    for (const [key, value] of Object.entries(config)) {
      if (lines.length >= MAX_SUMMARY_LINES) {
        break;
      }
      if (usedKeys.has(key)) {
        continue;
      }
      const formatted = formatSummaryValue(key, value);
      if (formatted) {
        lines.push(`${key}: ${formatted}`);
      }
    }
  }

  return lines;
}

/** Empty/omitted `platforms` in catalog.v0.2.0.json means both linux & windows are supported. */
export function getCatalogDisplayPlatforms(
  platforms?: readonly FleetPlatform[]
): FleetConfigurationPlatform[] {
  if (!platforms || platforms.length === 0) {
    return ['linux', 'windows'];
  }
  const out: FleetConfigurationPlatform[] = [];
  if (platforms.includes('linux')) {
    out.push('linux');
  }
  if (platforms.includes('windows')) {
    out.push('windows');
  }
  return out.length > 0 ? out : ['linux', 'windows'];
}

export function isComponentCompatibleWithPlatform(
  platforms: readonly FleetPlatform[] | undefined,
  targetPlatform: FleetConfigurationPlatform
): boolean {
  if (!platforms || platforms.length === 0) {
    return true;
  }
  return platforms.includes(targetPlatform);
}

/** Deduplicates refs and checks each against catalog platform restrictions. */
export function checkPlatformCompatibility(
  components: readonly FleetComponentRef[],
  platform: FleetConfigurationPlatform,
  catalog: readonly FleetCatalogComponent[]
): PlatformCompatibilityResult {
  const catalogByRef = new Map<string, FleetCatalogComponent>();
  for (const item of catalog) {
    catalogByRef.set(`${item.kind}:${item.type}`, item);
  }

  const seen = new Set<string>();
  const incompatible: PlatformCompatibilityIssue[] = [];
  let checkedCount = 0;

  for (const ref of components) {
    const key = `${ref.kind}:${ref.type}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    checkedCount += 1;

    const spec = catalogByRef.get(key);
    if (!spec) {
      continue;
    }
    if (!isComponentCompatibleWithPlatform(spec.platforms, platform)) {
      incompatible.push({
        kind: ref.kind,
        type: ref.type,
        supportedPlatforms: [...(spec.platforms ?? [])],
      });
    }
  }

  return {
    compatible: incompatible.length === 0,
    incompatible,
    checkedCount,
  };
}

export function extractComponentRefsFromGraph(
  graph: FleetComposerGraph
): FleetComponentRef[] {
  const seen = new Set<string>();
  const refs: FleetComponentRef[] = [];

  const push = (
    kind: FleetComponentKind,
    nodes?: readonly FleetComposerNode[]
  ) => {
    for (const node of nodes ?? []) {
      const type = node.type?.trim();
      if (!type) {
        continue;
      }
      const key = `${kind}:${type}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      refs.push({ kind, type });
    }
  };

  push('extension', graph.extensions);
  push('receiver', graph.receivers);
  push('processor', graph.processors);
  push('exporter', graph.exporters);
  return refs;
}

export function extractComponentRefsFromYaml(
  yaml: string
): FleetComponentRef[] {
  const parsed = parseConfigPipelineGraph(yaml);
  if (!parsed.ok) {
    return [];
  }
  const seen = new Set<string>();
  const refs: FleetComponentRef[] = [];
  const kinds: readonly FleetComponentKind[] = [
    'extension',
    'receiver',
    'processor',
    'exporter',
    'connector',
  ];

  for (const kind of kinds) {
    for (const node of Object.values(parsed.data.nodes[kind])) {
      const type = node.type?.trim();
      if (!type) {
        continue;
      }
      const key = `${kind}:${type}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      refs.push({ kind, type });
    }
  }
  return refs;
}

export function extractReferencedEnvVars(yaml: string): string[] {
  if (!yaml) {
    return [];
  }
  const vars = new Set<string>();
  ENV_REF_REGEX.lastIndex = 0;
  let match = ENV_REF_REGEX.exec(yaml);
  while (match !== null) {
    const name = match[1]?.trim();
    if (name) {
      vars.add(name);
    }
    match = ENV_REF_REGEX.exec(yaml);
  }
  return Array.from(vars).sort();
}

function sanitizeNodeForApi(node: FleetComposerNode): FleetComposerNode {
  const trimmedName = typeof node.name === 'string' ? node.name.trim() : '';
  const sanitized: FleetComposerNode = {
    type: node.type.trim(),
    ...(trimmedName ? { name: trimmedName } : {}),
    ...(node.config && Object.keys(node.config).length > 0
      ? { config: node.config }
      : {}),
  };
  return sanitized;
}

/**
 * Normalizes a Composer graph to strictly match Go `ComposerDocument` (which uses
 * `DisallowUnknownFields()` and accepts `type`, optional `name`, and optional `config`).
 */
export function sanitizeComposerGraphForApi(
  graph: FleetComposerGraph
): FleetComposerGraph {
  const extensions = (graph.extensions ?? []).map(sanitizeNodeForApi);
  const receivers = (graph.receivers ?? []).map(sanitizeNodeForApi);
  const processors = (graph.processors ?? []).map(sanitizeNodeForApi);
  const exporters = (graph.exporters ?? []).map(sanitizeNodeForApi);
  const pipelines = (graph.pipelines ?? []).map((pipeline) => {
    const trimmedName =
      typeof pipeline.name === 'string' ? pipeline.name.trim() : '';
    return {
      signal: pipeline.signal,
      ...(trimmedName ? { name: trimmedName } : {}),
      receivers: [...pipeline.receivers],
      ...(pipeline.processors?.length
        ? { processors: [...pipeline.processors] }
        : {}),
      exporters: [...pipeline.exporters],
    };
  });

  return {
    schema_version: graph.schema_version || FLEET_COMPOSER_SCHEMA_VERSION,
    ...(extensions.length > 0 ? { extensions } : {}),
    receivers,
    ...(processors.length > 0 ? { processors } : {}),
    exporters,
    pipelines,
  };
}
