import type {
  FleetCatalogComponent,
  FleetComposerGraph,
  FleetComposerNode,
  FleetComposerNodeKind,
  FleetComposerSignal,
} from '@/types/fleet-config';
import { getNodeKey } from './fleet-composer-graph';

export const MANAGED_EGRESS_TYPES = new Set(['otlphttp', 'otlp_http']);
export const MANAGED_EGRESS_LOCKED_FIELDS = new Set(['endpoint', 'auth']);
export const MANAGED_EGRESS_DEFAULT_CONFIG: Record<string, unknown> = {
  endpoint: '${env:OTEL_GATEWAY_ENDPOINT}',
  auth: { authenticator: 'bearertokenauth' },
};

export function isManagedEgressNode(
  kind: FleetComposerNodeKind,
  node: Pick<FleetComposerNode, 'id' | 'type' | 'config'>
): boolean {
  if (kind !== 'exporter' || !MANAGED_EGRESS_TYPES.has(node.type)) {
    return false;
  }
  const cfg = node.config ?? {};
  const endpoint = typeof cfg.endpoint === 'string' ? cfg.endpoint : '';
  const auth =
    cfg.auth && typeof cfg.auth === 'object'
      ? (cfg.auth as Record<string, unknown>)
      : null;
  const key = getNodeKey(node);
  return (
    endpoint.includes('OTEL_GATEWAY_ENDPOINT') ||
    auth?.authenticator === 'bearertokenauth' ||
    key === 'otlphttp' ||
    key.startsWith('otlphttp/')
  );
}

export function isExporterComponentLocked(
  component: Pick<FleetCatalogComponent, 'kind'>
): boolean {
  return component.kind === 'exporter';
}

export function ensureManagedEgressInGraph(
  graph: FleetComposerGraph,
  preferredSignal?: FleetComposerSignal | null
): FleetComposerGraph {
  let exporters = graph.exporters;
  let managed = exporters.find((node) => isManagedEgressNode('exporter', node));

  if (!managed) {
    managed = {
      type: 'otlphttp',
      config: { ...MANAGED_EGRESS_DEFAULT_CONFIG },
    };
    exporters = [...exporters, managed];
  }

  const managedKey = getNodeKey(managed);
  let changed = exporters !== graph.exporters;
  const pipelines = graph.pipelines.map((pipeline) => {
    const shouldWire =
      pipeline.signal === preferredSignal || pipeline.exporters.length === 0;
    if (!shouldWire || pipeline.exporters.includes(managedKey)) {
      return pipeline;
    }
    changed = true;
    return {
      ...pipeline,
      exporters: [...pipeline.exporters, managedKey],
    };
  });

  if (!changed) {
    return graph;
  }

  return {
    ...graph,
    exporters,
    pipelines,
  };
}
