export const GRAPH_NODE_KINDS = [
  'SITE',
  'ROOM',
  'RACK',
  'NODE',
  'PDU',
  'COOLING',
  'WORKLOAD',
] as const;

export type GraphNodeKind = (typeof GRAPH_NODE_KINDS)[number];

export const GRAPH_EDGE_KINDS = [
  'contains',
  'runs_on',
  'depends_on',
  'powered_by',
  'cooled_by',
] as const;

export type GraphEdgeKind = (typeof GRAPH_EDGE_KINDS)[number];

export const DECLARED_RELATION_KINDS = [
  'depends_on',
  'powered_by',
  'cooled_by',
] as const;

export type DeclaredRelationKind = (typeof DECLARED_RELATION_KINDS)[number];

export const EDGE_EVIDENCE_TYPES = ['declared', 'observed'] as const;

export type EdgeEvidence = (typeof EDGE_EVIDENCE_TYPES)[number];

export type GraphNodeLifecycleState = 'ACTIVE' | 'MAINTENANCE' | 'RETIRED';

export interface GraphNode {
  asset_ref: string;
  kind: GraphNodeKind;
  name: string;
  site_id?: string | null;
  room_id?: string | null;
  rack_id?: string | null;
  asset_id?: string | null;
  agent_id?: string | null;
  hostname?: string | null;
  lifecycle_state?: GraphNodeLifecycleState | null;
  labels?: Record<string, string>;
}

export interface GraphEdge {
  edge_id: string;
  src_asset_ref: string;
  dst_asset_ref: string;
  kind: GraphEdgeKind;
  weight: number;
  evidence: EdgeEvidence;
  relation_id?: string | null;
}

export interface AssetGraphSnapshot {
  graph_version: string;
  generated_at: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface BlastRadiusImpactedNode {
  node: GraphNode;
  hop_distance: number;
}

export interface BlastRadiusResult {
  root_asset_ref: string;
  graph_version: string;
  depth: number;
  impacted_nodes: BlastRadiusImpactedNode[];
  edges: GraphEdge[];
}

export interface AssetGraphSnapshotParams {
  site_id?: string | null;
  room_id?: string | null;
  at?: string | null;
}

export interface CreateAssetGraphRelationRequest {
  src_asset_ref: string;
  dst_asset_ref: string;
  kind: DeclaredRelationKind;
  weight?: number;
}
