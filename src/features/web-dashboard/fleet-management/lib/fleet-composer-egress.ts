import type {
  FleetCatalogComponent,
  FleetComposerGraph,
  FleetComposerNode,
  FleetComposerNodeKind,
  FleetComposerSignal,
} from '@/types/fleet-config';
import {
  ensureExtensionInGraph,
  getNodeKey,
  getPipelineId,
} from './fleet-composer-graph';

export const MANAGED_EGRESS_TYPES = new Set(['otlp_http', 'otlphttp']);
export const MANAGED_EGRESS_LOCKED_FIELDS = new Set([
  'endpoint',
  'auth',
  'tls',
]);
export const MANAGED_EGRESS_EXTENSION: FleetComposerNode = {
  type: 'bearertokenauth',
  name: 'otlp',
  config: {
    filename: '${env:AR_IMMS_OTLP_TOKEN_FILE}',
  },
};
export const MANAGED_EGRESS_DEFAULT_CONFIG: Record<string, unknown> = {
  endpoint: 'https://${env:OTEL_GATEWAY_ENDPOINT}',
  encoding: 'proto',
  compression: 'gzip',
  auth: { authenticator: 'bearertokenauth/otlp' },
  tls: {
    ca_file: '${env:AR_IMMS_OTLP_CA_FILE}',
    insecure: false,
  },
};

const VISUAL_ALLOWED_EXPORTERS = new Set(['otlp_http', 'debug', 'nop']);

/**
 * Only locks the canonical default AR-IMMS gateway exporter (`otlp_http` with no custom name
 * referencing `OTEL_GATEWAY_ENDPOINT` or `bearertokenauth`). Named secondary exporters like
 * `otlp_http/secondary`, `debug`, and `nop` stay freely editable/removable.
 */
export function isManagedEgressNode(
  kind: FleetComposerNodeKind,
  node: Pick<FleetComposerNode, 'name' | 'type' | 'config'>
): boolean {
  if (kind !== 'exporter' || !MANAGED_EGRESS_TYPES.has(node.type)) {
    return false;
  }
  if (node.name?.trim()) {
    return false;
  }
  const cfg = node.config ?? {};
  const endpoint = typeof cfg.endpoint === 'string' ? cfg.endpoint : '';
  const auth =
    cfg.auth && typeof cfg.auth === 'object'
      ? (cfg.auth as Record<string, unknown>)
      : null;
  const authenticator =
    typeof auth?.authenticator === 'string' ? auth.authenticator : '';
  const key = getNodeKey(node);
  return (
    endpoint.includes('OTEL_GATEWAY_ENDPOINT') ||
    authenticator === 'bearertokenauth' ||
    authenticator === 'bearertokenauth/otlp' ||
    key === 'otlp_http' ||
    key === 'otlphttp'
  );
}

export function isVisualExporterAllowed(
  component: Pick<FleetCatalogComponent, 'kind' | 'type'>
): boolean {
  return (
    component.kind === 'exporter' &&
    VISUAL_ALLOWED_EXPORTERS.has(component.type)
  );
}

export function isExporterComponentLocked(
  component: Pick<FleetCatalogComponent, 'kind'>
): boolean {
  return component.kind === 'exporter';
}

export function ensureManagedEgressInGraph(
  graph: FleetComposerGraph,
  preferredSignal?: FleetComposerSignal | null,
  preferredPipelineId?: string | null
): FleetComposerGraph {
  let exporters = graph.exporters;
  let managed = exporters.find((node) => isManagedEgressNode('exporter', node));

  if (!managed) {
    managed = {
      type: 'otlp_http',
      config: {
        ...MANAGED_EGRESS_DEFAULT_CONFIG,
        auth: { authenticator: 'bearertokenauth/otlp' },
        tls: {
          ca_file: '${env:AR_IMMS_OTLP_CA_FILE}',
          insecure: false,
        },
      },
    };
    exporters = [...exporters, managed];
  }

  const managedKey = getNodeKey(managed);
  let changed = exporters !== graph.exporters;
  const pipelines = graph.pipelines.map((pipeline) => {
    const matchesTarget = preferredPipelineId
      ? getPipelineId(pipeline) === preferredPipelineId
      : pipeline.signal === preferredSignal;
    const shouldWire = matchesTarget || pipeline.exporters.length === 0;
    if (!shouldWire || pipeline.exporters.includes(managedKey)) {
      return pipeline;
    }
    changed = true;
    return {
      ...pipeline,
      exporters: [...pipeline.exporters, managedKey],
    };
  });

  let nextGraph: FleetComposerGraph = changed
    ? {
        ...graph,
        exporters,
        pipelines,
      }
    : graph;

  const auth =
    managed.config?.auth && typeof managed.config.auth === 'object'
      ? (managed.config.auth as Record<string, unknown>)
      : null;
  if (auth?.authenticator === 'bearertokenauth/otlp') {
    nextGraph = ensureExtensionInGraph(nextGraph, MANAGED_EGRESS_EXTENSION);
  }

  return nextGraph;
}
