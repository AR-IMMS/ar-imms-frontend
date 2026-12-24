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

export function getGraphNodes(
  graph: FleetComposerGraph,
  kind: FleetComposerNodeKind
): FleetComposerNode[] {
  return graph[FLEET_COMPOSER_GROUP_KEY[kind]] ?? [];
}

export function getPipelineKeys(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal,
  kind: FleetComposerNodeKind
): string[] {
  const pipeline = graph.pipelines.find((item) => item.signal === signal);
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
  mapper: (_keys: string[]) => string[]
): FleetComposerGraph {
  const field = FLEET_COMPOSER_GROUP_KEY[kind];
  return {
    ...graph,
    pipelines: graph.pipelines.map((pipeline) =>
      pipeline.signal === signal
        ? { ...pipeline, [field]: mapper(pipeline[field] ?? []) }
        : pipeline
    ),
  };
}

export function addGraphNode(
  graph: FleetComposerGraph,
  component: FleetCatalogComponent,
  activeSignal: FleetComposerSignal | null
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
    (component.supported_signals ?? []).includes(activeSignal);
  if (activeSignal && supportsSignal) {
    next = mapPipeline(next, activeSignal, kind, (keys) => [...keys, key]);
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
  ref: FleetNodeRef
): FleetComposerGraph {
  return mapPipeline(graph, signal, ref.kind, (keys) =>
    keys.includes(ref.key)
      ? keys.filter((key) => key !== ref.key)
      : [...keys, ref.key]
  );
}

export function addGraphPipeline(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal
): FleetComposerGraph {
  if (graph.pipelines.some((pipeline) => pipeline.signal === signal)) {
    return graph;
  }
  return {
    ...graph,
    pipelines: [
      ...graph.pipelines,
      { signal, receivers: [], processors: [], exporters: [] },
    ],
  };
}

export function removeGraphPipeline(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal
): FleetComposerGraph {
  return {
    ...graph,
    pipelines: graph.pipelines.filter((pipeline) => pipeline.signal !== signal),
  };
}

export function moveProcessorInPipeline(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal,
  key: string,
  direction: 'up' | 'down'
): FleetComposerGraph {
  return mapPipeline(graph, signal, 'processor', (keys) => {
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
  });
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

export function isGraphDeployable(graph: FleetComposerGraph): boolean {
  return (
    graph.receivers.length > 0 &&
    graph.exporters.length > 0 &&
    graph.pipelines.length > 0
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
