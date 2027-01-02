import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeAssetGraphSnapshot,
  normalizeBlastRadiusResult,
} from '../src/services/asset-graph/asset-graph-normalizer.ts';

test('normalizes core-backend blast-radius wire shape (impacted, max_depth)', () => {
  const result = normalizeBlastRadiusResult({
    root_asset_ref: 'asset:node-01',
    graph_version: 'abc123def456',
    max_depth: 3,
    impacted: [
      {
        asset_ref: 'asset:node-02',
        kind: 'asset',
        name: 'App Server 02',
        distance: 1,
        path_edge_kinds: ['depends_on'],
      },
    ],
  });

  assert.equal(result.root_asset_ref, 'asset:node-01');
  assert.equal(result.depth, 3);
  assert.equal(result.impacted_nodes.length, 2);
  assert.equal(result.impacted_nodes[0]?.node.asset_ref, 'asset:node-01');
  assert.equal(result.impacted_nodes[0]?.hop_distance, 0);
  assert.equal(result.impacted_nodes[1]?.node.asset_ref, 'asset:node-02');
  assert.equal(result.impacted_nodes[1]?.hop_distance, 1);
});

test('normalizes OpenAPI blast-radius wire shape (impacted_nodes, depth)', () => {
  const result = normalizeBlastRadiusResult({
    root_asset_ref: 'rack:a1',
    graph_version: '0123456789ab',
    depth: 2,
    impacted_nodes: [
      {
        node: {
          asset_ref: 'asset:pdu-1',
          kind: 'PDU',
          name: 'PDU A1',
          lifecycle_state: 'ACTIVE',
        },
        hop_distance: 1,
      },
    ],
    edges: [
      {
        edge_id: 'e-1',
        src_asset_ref: 'rack:a1',
        dst_asset_ref: 'asset:pdu-1',
        kind: 'contains',
        weight: 1,
        evidence: 'observed',
      },
    ],
  });

  assert.equal(result.depth, 2);
  assert.equal(result.impacted_nodes.length, 1);
  assert.equal(result.impacted_nodes[0]?.node.kind, 'PDU');
  assert.equal(result.edges.length, 1);
  assert.equal(result.edges[0]?.src_asset_ref, 'rack:a1');
});

test('normalizes core-backend snapshot nodes and edges', () => {
  const snapshot = normalizeAssetGraphSnapshot({
    graph_version: 'deadbeef1234',
    generated_at: '2026-12-28T00:00:00.000Z',
    nodes: [
      {
        ref: 'asset:srv-1',
        kind: 'asset',
        id: 'srv-1',
        name: 'srv-1',
        status: 'ACTIVE',
        asset_type: 'NODE',
        labels: { site_id: 's1', room_id: 'r1', rack_id: 'rk1', agent_id: 'a1' },
      },
    ],
    edges: [
      {
        id: 'rel-1',
        kind: 'depends_on',
        src_ref: 'asset:srv-1',
        dst_ref: 'asset:srv-2',
        weight: 1,
        source: 'explicit',
      },
    ],
  });

  assert.equal(snapshot.nodes[0]?.asset_ref, 'asset:srv-1');
  assert.equal(snapshot.nodes[0]?.kind, 'NODE');
  assert.equal(snapshot.nodes[0]?.asset_id, 'srv-1');
  assert.equal(snapshot.nodes[0]?.site_id, 's1');
  assert.equal(snapshot.edges[0]?.edge_id, 'rel-1');
  assert.equal(snapshot.edges[0]?.src_asset_ref, 'asset:srv-1');
  assert.equal(snapshot.edges[0]?.evidence, 'declared');
  assert.equal(snapshot.edges[0]?.relation_id, 'rel-1');
});
