import {
  FLEET_COMPOSER_GROUP_KEY,
  FLEET_COMPOSER_KINDS,
} from './fleet-composer-constants';
import { FLEET_COMPOSER_SCHEMA_VERSION } from './fleet-constants';
import type {
  FleetCatalogComponent,
  FleetComposerGraph,
  FleetComposerNode,
  FleetComposerNodeKind,
  FleetComposerPipeline,
  FleetComposerSignal,
} from '@/types/fleet-config';

export type FleetNodeConfig = Record<string, unknown>;

export interface FleetNodeRef {
  kind: FleetComposerNodeKind;
  key: string;
}

export function createEmptyComposerGraph(): FleetComposerGraph {
  return {
    schema_version: FLEET_COMPOSER_SCHEMA_VERSION,
    receivers: [],
    processors: [],
    exporters: [],
    pipelines: [],
  };
}

/** Compiled component key: `<type>` or `<type>/<name>` when an instance name is set. */
export function getNodeKey(node: FleetComposerNode): string {
  const name = node.name?.trim();
  return name ? `${node.type}/${name}` : node.type;
}

/** Compiled pipeline key: `<signal>` or `<signal>/<name>` when a pipeline name is set. */
export function getPipelineId(
  pipeline: Pick<FleetComposerPipeline, 'signal' | 'name'>
): string {
  const name = pipeline.name?.trim();
  return name ? `${pipeline.signal}/${name}` : pipeline.signal;
}

export function getPipelinesBySignal(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal
): FleetComposerPipeline[] {
  return graph.pipelines.filter((pipeline) => pipeline.signal === signal);
}

export function findPipeline(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal,
  pipelineId?: string | null
): FleetComposerPipeline | undefined {
  if (pipelineId) {
    const exact = graph.pipelines.find(
      (pipeline) => getPipelineId(pipeline) === pipelineId
    );
    if (exact) {
      return exact;
    }
  }
  return graph.pipelines.find((pipeline) => pipeline.signal === signal);
}

export function getGraphNodes(
  graph: FleetComposerGraph,
  kind: FleetComposerNodeKind
): FleetComposerNode[] {
  return graph[FLEET_COMPOSER_GROUP_KEY[kind]] ?? [];
}

export function getPipelineKeys(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal,
  kind: FleetComposerNodeKind,
  pipelineId?: string | null
): string[] {
  const pipeline = findPipeline(graph, signal, pipelineId);
  return pipeline ? (pipeline[FLEET_COMPOSER_GROUP_KEY[kind]] ?? []) : [];
}

function withNodes(
  graph: FleetComposerGraph,
  kind: FleetComposerNodeKind,
  nodes: FleetComposerNode[]
): FleetComposerGraph {
  return { ...graph, [FLEET_COMPOSER_GROUP_KEY[kind]]: nodes };
}

function nextInstanceId(
  nodes: FleetComposerNode[],
  type: string
): string | null {
  const sameType = nodes.filter((node) => node.type === type);
  if (sameType.length === 0) {
    return null;
  }
  const taken = new Set(nodes.map(getNodeKey));
  let index = sameType.length + 1;
  while (taken.has(`${type}/${index}`)) {
    index += 1;
  }
  return String(index);
}

function mapPipeline(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal,
  kind: FleetComposerNodeKind,
  mapper: (_keys: string[]) => string[],
  pipelineId?: string | null
): FleetComposerGraph {
  const target = findPipeline(graph, signal, pipelineId);
  if (!target) {
    return graph;
  }
  const targetId = getPipelineId(target);
  const field = FLEET_COMPOSER_GROUP_KEY[kind];
  return {
    ...graph,
    pipelines: graph.pipelines.map((pipeline) =>
      getPipelineId(pipeline) === targetId
        ? { ...pipeline, [field]: mapper(pipeline[field] ?? []) }
        : pipeline
    ),
  };
}

export function addGraphNode(
  graph: FleetComposerGraph,
  component: FleetCatalogComponent,
  activeSignal: FleetComposerSignal | null,
  pipelineId?: string | null
): { graph: FleetComposerGraph; ref: FleetNodeRef } | null {
  if (component.kind === 'extension' || component.kind === 'connector') {
    return null;
  }
  const kind = component.kind;
  const nodes = getGraphNodes(graph, kind);
  const instanceName = nextInstanceId(nodes, component.type);
  const node: FleetComposerNode = {
    type: component.type,
    ...(instanceName ? { name: instanceName } : {}),
    config: { ...(component.default_config ?? {}) },
  };
  const key = getNodeKey(node);
  let next = withNodes(graph, kind, [...nodes, node]);
  const supportsSignal =
    activeSignal !== null &&
    ((component.supported_signals?.length ?? 0) === 0 ||
      (component.supported_signals ?? []).includes(activeSignal));
  if (activeSignal && supportsSignal) {
    next = mapPipeline(
      next,
      activeSignal,
      kind,
      (keys) => (keys.includes(key) ? keys : [...keys, key]),
      pipelineId
    );
  }
  return { graph: next, ref: { kind, key } };
}

export function removeGraphNode(
  graph: FleetComposerGraph,
  ref: FleetNodeRef
): FleetComposerGraph {
  let next = withNodes(
    graph,
    ref.kind,
    getGraphNodes(graph, ref.kind).filter(
      (node) => getNodeKey(node) !== ref.key
    )
  );
  const field = FLEET_COMPOSER_GROUP_KEY[ref.kind];
  next = {
    ...next,
    pipelines: next.pipelines.map((pipeline) => ({
      ...pipeline,
      [field]: (pipeline[field] ?? []).filter((key) => key !== ref.key),
    })),
  };
  return next;
}

export function updateGraphNodeConfig(
  graph: FleetComposerGraph,
  ref: FleetNodeRef,
  config: FleetNodeConfig
): FleetComposerGraph {
  return withNodes(
    graph,
    ref.kind,
    getGraphNodes(graph, ref.kind).map((node) =>
      getNodeKey(node) === ref.key ? { ...node, config } : node
    )
  );
}

export function toggleNodeInPipeline(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal,
  ref: FleetNodeRef,
  pipelineId?: string | null
): FleetComposerGraph {
  return mapPipeline(
    graph,
    signal,
    ref.kind,
    (keys) =>
      keys.includes(ref.key)
        ? keys.filter((key) => key !== ref.key)
        : [...keys, ref.key],
    pipelineId
  );
}

export function addGraphPipeline(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal,
  name?: string
): FleetComposerGraph {
  const trimmedName = name?.trim();
  const targetId = trimmedName ? `${signal}/${trimmedName}` : signal;
  if (
    graph.pipelines.some((pipeline) =>
      trimmedName
        ? getPipelineId(pipeline) === targetId
        : pipeline.signal === signal
    )
  ) {
    return graph;
  }
  return {
    ...graph,
    pipelines: [
      ...graph.pipelines,
      {
        signal,
        ...(trimmedName ? { name: trimmedName } : {}),
        receivers: [],
        processors: [],
        exporters: [],
      },
    ],
  };
}

export function removeGraphPipeline(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal,
  pipelineId?: string | null
): FleetComposerGraph {
  const target = findPipeline(graph, signal, pipelineId);
  if (!target) {
    return graph;
  }
  const targetId = getPipelineId(target);
  return {
    ...graph,
    pipelines: graph.pipelines.filter(
      (pipeline) => getPipelineId(pipeline) !== targetId
    ),
  };
}

export function moveProcessorInPipeline(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal,
  key: string,
  direction: 'up' | 'down',
  pipelineId?: string | null
): FleetComposerGraph {
  return mapPipeline(
    graph,
    signal,
    'processor',
    (keys) => {
      const index = keys.indexOf(key);
      if (index === -1) {
        return keys;
      }
      const target = direction === 'up' ? index - 1 : index + 1;
      if (target < 0 || target >= keys.length) {
        return keys;
      }
      const next = [...keys];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    },
    pipelineId
  );
}

export function ensureExtensionInGraph(
  graph: FleetComposerGraph,
  extension: FleetComposerNode
): FleetComposerGraph {
  const existing = graph.extensions ?? [];
  const key = getNodeKey(extension);
  if (existing.some((item) => getNodeKey(item) === key)) {
    return graph;
  }
  return {
    ...graph,
    extensions: [...existing, extension],
  };
}

export function countGraphNodes(graph: FleetComposerGraph): number {
  return FLEET_COMPOSER_KINDS.reduce(
    (total, kind) => total + getGraphNodes(graph, kind).length,
    0
  );
}

/** Matches Go `compiler.go`: every pipeline must have >= 1 receiver and >= 1 exporter. */
export function isGraphDeployable(graph: FleetComposerGraph): boolean {
  return (
    graph.pipelines.length > 0 &&
    graph.pipelines.every(
      (pipeline) =>
        pipeline.receivers.length > 0 && pipeline.exporters.length > 0
    )
  );
}

export function findNodeConfig(
  graph: FleetComposerGraph,
  ref: FleetNodeRef
): FleetNodeConfig {
  const node = getGraphNodes(graph, ref.kind).find(
    (item) => getNodeKey(item) === ref.key
  );
  return node?.config ?? {};
}

/** Serialises graph + description so Save can verify the last dry-run still applies. */
export function createGraphFingerprint(
  graph: FleetComposerGraph,
  description: string
): string {
  return JSON.stringify({ graph, description: description.trim() });
}
