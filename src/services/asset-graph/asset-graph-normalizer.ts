import type {
  AssetGraphSnapshot,
  BlastRadiusImpactedNode,
  BlastRadiusResult,
  EdgeEvidence,
  GraphEdge,
  GraphEdgeKind,
  GraphNode,
  GraphNodeKind,
  GraphNodeLifecycleState,
} from '../../types/asset-graph';

type RawRecord = Record<string, unknown>;

const VALID_NODE_KINDS = new Set<GraphNodeKind>([
  'SITE',
  'ROOM',
  'RACK',
  'NODE',
  'PDU',
  'COOLING',
  'WORKLOAD',
]);

const VALID_LIFECYCLE_STATES = new Set<GraphNodeLifecycleState>([
  'ACTIVE',
  'MAINTENANCE',
  'RETIRED',
]);

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function asStringMap(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === 'string') out[k] = v;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function normalizeNodeKind(
  rawKind: unknown,
  rawAssetType?: unknown,
  rawRef?: string
): GraphNodeKind {
  const upperKind = typeof rawKind === 'string' ? rawKind.toUpperCase() : '';
  if (VALID_NODE_KINDS.has(upperKind as GraphNodeKind)) {
    return upperKind as GraphNodeKind;
  }
  if (upperKind === 'ASSET' && typeof rawAssetType === 'string') {
    const upperAssetType = rawAssetType.toUpperCase();
    if (VALID_NODE_KINDS.has(upperAssetType as GraphNodeKind)) {
      return upperAssetType as GraphNodeKind;
    }
  }
  if (rawRef) {
    const prefix = rawRef.split(':')[0]?.toUpperCase() ?? '';
    if (VALID_NODE_KINDS.has(prefix as GraphNodeKind)) {
      return prefix as GraphNodeKind;
    }
  }
  return 'NODE';
}

function normalizeLifecycleState(
  value: unknown
): GraphNodeLifecycleState | null {
  if (typeof value !== 'string') return null;
  const upper = value.toUpperCase();
  return VALID_LIFECYCLE_STATES.has(upper as GraphNodeLifecycleState)
    ? (upper as GraphNodeLifecycleState)
    : null;
}

export function normalizeGraphNode(raw: unknown): GraphNode {
  const r = isRecord(raw) ? raw : {};
  const assetRef = asString(r.asset_ref) ?? asString(r.ref) ?? '';
  const labels = asStringMap(r.labels);
  return {
    asset_ref: assetRef,
    kind: normalizeNodeKind(r.kind, r.asset_type, assetRef),
    name: asString(r.name) ?? assetRef,
    site_id: asString(r.site_id) ?? labels?.site_id ?? null,
    room_id: asString(r.room_id) ?? labels?.room_id ?? null,
    rack_id: asString(r.rack_id) ?? labels?.rack_id ?? null,
    asset_id:
      asString(r.asset_id) ??
      (assetRef.startsWith('asset:') ? asString(r.id) : null) ??
      null,
    agent_id: asString(r.agent_id) ?? labels?.agent_id ?? null,
    hostname: asString(r.hostname) ?? labels?.hostname ?? null,
    lifecycle_state:
      normalizeLifecycleState(r.lifecycle_state) ??
      normalizeLifecycleState(r.status),
    ...(labels ? { labels } : {}),
  };
}

export function normalizeGraphEdge(raw: unknown): GraphEdge {
  const r = isRecord(raw) ? raw : {};
  const edgeId = asString(r.edge_id) ?? asString(r.id) ?? '';
  const srcAssetRef = asString(r.src_asset_ref) ?? asString(r.src_ref) ?? '';
  const dstAssetRef = asString(r.dst_asset_ref) ?? asString(r.dst_ref) ?? '';
  const evidence: EdgeEvidence =
    r.evidence === 'declared' || r.evidence === 'observed'
      ? r.evidence
      : r.source === 'explicit'
        ? 'declared'
        : 'observed';
  const relationId =
    asString(r.relation_id) ??
    (r.source === 'explicit' ? (asString(r.id) ?? null) : null);

  return {
    edge_id: edgeId,
    src_asset_ref: srcAssetRef,
    dst_asset_ref: dstAssetRef,
    kind: (asString(r.kind) ?? 'depends_on') as GraphEdgeKind,
    weight: typeof r.weight === 'number' ? r.weight : 1,
    evidence,
    relation_id: relationId,
  };
}

export function normalizeAssetGraphSnapshot(raw: unknown): AssetGraphSnapshot {
  const r = isRecord(raw) ? raw : {};
  return {
    graph_version: asString(r.graph_version) ?? '',
    generated_at: asString(r.generated_at) ?? '',
    nodes: Array.isArray(r.nodes) ? r.nodes.map(normalizeGraphNode) : [],
    edges: Array.isArray(r.edges) ? r.edges.map(normalizeGraphEdge) : [],
  };
}

export function normalizeBlastRadiusResult(
  raw: unknown,
  requestedDepth = 2
): BlastRadiusResult {
  const r = isRecord(raw) ? raw : {};
  const rootAssetRef = asString(r.root_asset_ref) ?? '';
  const depth =
    typeof r.depth === 'number'
      ? r.depth
      : typeof r.max_depth === 'number'
        ? r.max_depth
        : requestedDepth;

  let impactedNodes: BlastRadiusImpactedNode[] = [];
  if (Array.isArray(r.impacted_nodes)) {
    impactedNodes = r.impacted_nodes.map((entry) => {
      const item = isRecord(entry) ? entry : {};
      return {
        node: normalizeGraphNode(item.node),
        hop_distance:
          typeof item.hop_distance === 'number' ? item.hop_distance : 0,
      };
    });
  } else if (Array.isArray(r.impacted)) {
    impactedNodes = r.impacted.map((entry) => {
      const item = isRecord(entry) ? entry : {};
      return {
        node: normalizeGraphNode(item),
        hop_distance:
          typeof item.distance === 'number'
            ? item.distance
            : typeof item.hop_distance === 'number'
              ? item.hop_distance
              : 0,
      };
    });
    if (
      rootAssetRef &&
      !impactedNodes.some((item) => item.node.asset_ref === rootAssetRef)
    ) {
      impactedNodes.unshift({
        node: {
          asset_ref: rootAssetRef,
          kind: normalizeNodeKind(undefined, undefined, rootAssetRef),
          name: rootAssetRef,
        },
        hop_distance: 0,
      });
    }
  }

  return {
    root_asset_ref: rootAssetRef,
    graph_version: asString(r.graph_version) ?? '',
    depth,
    impacted_nodes: impactedNodes,
    edges: Array.isArray(r.edges) ? r.edges.map(normalizeGraphEdge) : [],
  };
}
