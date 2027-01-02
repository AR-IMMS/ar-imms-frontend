'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import type { GraphEdge, GraphNode } from '@/types/asset-graph';
import {
  GRAPH_EDGE_EVIDENCE_LABEL,
  GRAPH_EDGE_KIND_LABEL,
} from '../../lib/incident-domain-constants';
import { GraphNodeKindBadge } from '../shared/incident-badges';

type SnapshotTab = 'edges' | 'nodes';

export function AssetGraphSnapshotTables({
  nodes,
  edges,
  canManageAssetGraph,
  isDeleting,
  onDeleteRelation,
  onSelectRootRef,
}: {
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
  canManageAssetGraph: boolean;
  isDeleting: boolean;
  onDeleteRelation: (_relationId: string) => void;
  onSelectRootRef: (_assetRef: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<SnapshotTab>('edges');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  return (
    <section className="overflow-hidden rounded-lg border border-border bg-surface-1">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2 px-4 py-2">
        <div
          role="tablist"
          aria-label="Asset graph snapshot tables"
          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-1 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'edges'}
            onClick={() => setActiveTab('edges')}
            className={`h-7 cursor-pointer rounded px-2.5 text-xs font-medium transition-colors ${
              activeTab === 'edges'
                ? 'bg-primary/12 font-semibold text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Edges ({edges.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'nodes'}
            onClick={() => setActiveTab('nodes')}
            className={`h-7 cursor-pointer rounded px-2.5 text-xs font-medium transition-colors ${
              activeTab === 'nodes'
                ? 'bg-primary/12 font-semibold text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Nodes ({nodes.length})
          </button>
        </div>
      </header>

      <div className="custom-scrollbar max-h-80 overflow-auto">
        {activeTab === 'edges' ? (
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-surface-2 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-3 py-2">Source</th>
                <th className="px-3 py-2">Relation</th>
                <th className="px-3 py-2">Target</th>
                <th className="px-3 py-2">Evidence</th>
                <th className="px-3 py-2 text-right">Weight</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono">
              {edges.map((edge) => {
                const srcNode = nodes.find(
                  (n) => n.asset_ref === edge.src_asset_ref
                );
                const confirming = pendingDeleteId === edge.relation_id;
                return (
                  <tr key={edge.edge_id} className="hover:bg-surface-2/50">
                    <td className="px-3 py-2 text-foreground">
                      <div className="flex items-center gap-2">
                        {srcNode ? (
                          <GraphNodeKindBadge kind={srcNode.kind} />
                        ) : null}
                        <span>{edge.src_asset_ref}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-primary">
                      {GRAPH_EDGE_KIND_LABEL[edge.kind]}
                    </td>
                    <td className="px-3 py-2 text-foreground">
                      {edge.dst_asset_ref}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {GRAPH_EDGE_EVIDENCE_LABEL[edge.evidence]}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-foreground">
                      {edge.weight}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {canManageAssetGraph && edge.relation_id ? (
                        confirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => {
                                onDeleteRelation(edge.relation_id!);
                                setPendingDeleteId(null);
                              }}
                              className="inline-flex h-7 cursor-pointer items-center rounded border border-critical/45 bg-critical/15 px-2 text-xs font-semibold text-critical hover:bg-critical/20 disabled:opacity-50"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="inline-flex h-7 cursor-pointer items-center rounded border border-border bg-surface-2 px-2 text-xs text-muted-foreground hover:text-foreground"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() =>
                              setPendingDeleteId(edge.relation_id!)
                            }
                            aria-label={`Delete relation ${edge.relation_id}`}
                            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-critical/35 bg-critical/10 px-2 text-xs text-critical hover:bg-critical/15 disabled:opacity-50"
                          >
                            <Trash2 className="size-3" />
                            <span>Delete</span>
                          </button>
                        )
                      ) : (
                        <CopyableUserId
                          value={edge.edge_id}
                          size="xs"
                          className="justify-end"
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-surface-2 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-3 py-2">Kind</th>
                <th className="px-3 py-2">Name / Asset Ref</th>
                <th className="px-3 py-2">Hostname</th>
                <th className="px-3 py-2">Agent ID</th>
                <th className="px-3 py-2">State</th>
                <th className="px-3 py-2">Labels</th>
                <th className="px-3 py-2 text-right">Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {nodes.map((node) => {
                const labelEntries = Object.entries(node.labels ?? {});
                return (
                  <tr key={node.asset_ref} className="hover:bg-surface-2/50">
                    <td className="px-3 py-2 align-top">
                      <GraphNodeKindBadge kind={node.kind} />
                    </td>
                    <td className="px-3 py-2 align-top">
                      <div className="space-y-0.5">
                        <div className="font-medium text-foreground">
                          {node.name}
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectRootRef(node.asset_ref)}
                          className="cursor-pointer font-mono text-xs text-primary hover:underline"
                        >
                          {node.asset_ref}
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-2 align-top font-mono text-foreground">
                      {node.hostname ?? '—'}
                    </td>
                    <td className="px-3 py-2 align-top font-mono text-muted-foreground">
                      {node.agent_id ?? '—'}
                    </td>
                    <td className="px-3 py-2 align-top font-mono text-muted-foreground">
                      {node.lifecycle_state ?? '—'}
                    </td>
                    <td className="px-3 py-2 align-top">
                      {labelEntries.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {labelEntries.map(([key, val]) => (
                            <span
                              key={key}
                              className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-foreground"
                            >
                              {key}={val}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 align-top text-right">
                      {node.rack_id && node.asset_id ? (
                        <Link
                          href={`/monitoring/${encodeURIComponent(node.rack_id)}/${encodeURIComponent(node.asset_id)}`}
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          <span>Monitoring</span>
                          <ArrowUpRight
                            className="size-3.5"
                            aria-hidden="true"
                          />
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
