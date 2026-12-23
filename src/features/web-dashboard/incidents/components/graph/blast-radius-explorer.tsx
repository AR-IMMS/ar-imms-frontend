'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowUpRight, GitFork } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useAssetBlastRadiusQuery } from '@/hooks/asset-graph/use-asset-graph-queries';
import type { GraphNode } from '@/types/asset-graph';
import {
  GRAPH_EDGE_EVIDENCE_LABEL,
  GRAPH_EDGE_KIND_LABEL,
} from '../../lib/incident-domain-constants';
import { shortDigest } from '../../lib/incident-formatters';
import { GraphNodeKindBadge } from '../shared/incident-badges';
import {
  IncidentEmptyState,
  IncidentTableSkeleton,
} from '../shared/incident-state-views';
import { AssetGraphSvg } from './asset-graph-svg';

const DEPTH_OPTIONS = [1, 2, 3] as const;

export function BlastRadiusExplorer({
  rootAssetRef,
  fallbackAssetRefs = [],
  focusedAssetRef,
  onSelectAssetRef,
}: {
  rootAssetRef?: string | null;
  fallbackAssetRefs?: string[];
  focusedAssetRef?: string | null;
  onSelectAssetRef?: (_assetRef: string) => void;
}) {
  const [depth, setDepth] = useState<number>(2);
  const [localSelectedRef, setLocalSelectedRef] = useState<string | null>(null);

  const selectedRef =
    focusedAssetRef ?? localSelectedRef ?? rootAssetRef ?? null;
  const query = useAssetBlastRadiusQuery(
    rootAssetRef,
    depth,
    Boolean(rootAssetRef)
  );

  const hopMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of query.data?.impacted_nodes ?? []) {
      map.set(item.node.asset_ref, item.hop_distance);
    }
    return map;
  }, [query.data?.impacted_nodes]);

  const nodes = useMemo(
    () => (query.data?.impacted_nodes ?? []).map((item) => item.node),
    [query.data?.impacted_nodes]
  );

  const selectedNode: GraphNode | null = useMemo(
    () => nodes.find((n) => n.asset_ref === selectedRef) ?? null,
    [nodes, selectedRef]
  );

  const handleSelect = (ref: string) => {
    setLocalSelectedRef(ref);
    onSelectAssetRef?.(ref);
  };

  if (!rootAssetRef) {
    return (
      <div className="space-y-4">
        <IncidentEmptyState
          icon={GitFork}
          title="No root_asset_ref assigned yet"
          description="Deterministic blast-radius traversal requires a resolved root_asset_ref. Linked or fallback asset references are listed below."
        />
        {fallbackAssetRefs.length > 0 ? (
          <div className="rounded-lg border border-border bg-surface-1 p-4">
            <h4 className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Affected Asset References ({fallbackAssetRefs.length})
            </h4>
            <div className="flex flex-wrap gap-2">
              {fallbackAssetRefs.map((ref) => (
                <CopyableUserId key={ref} value={ref} size="xs" />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-1 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-muted-foreground">Root:</span>
          <CopyableUserId value={rootAssetRef} size="xs" />
          {query.data ? (
            <span className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
              graph:{shortDigest(query.data.graph_version)}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Hop depth:</span>
          <div className="flex items-center rounded-md border border-border bg-surface-2 p-0.5">
            {DEPTH_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                aria-pressed={depth === opt}
                onClick={() => setDepth(opt)}
                className={`h-7 cursor-pointer rounded px-2.5 font-mono text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  depth === opt
                    ? 'bg-surface-1 text-primary shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {query.isLoading ? (
        <IncidentTableSkeleton rows={4} />
      ) : query.isError ? (
        <div className="space-y-3 rounded-lg border border-amber/35 bg-surface-1 p-4 text-xs">
          <div className="text-amber">
            Live blast radius lookup returned no graph subgraph for{' '}
            <span className="font-mono">{rootAssetRef}</span>. Showing episode
            references instead.
          </div>
          {fallbackAssetRefs.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {fallbackAssetRefs.map((ref) => (
                <CopyableUserId key={ref} value={ref} size="xs" />
              ))}
            </div>
          ) : null}
        </div>
      ) : query.data ? (
        <>
          <AssetGraphSvg
            nodes={nodes}
            edges={query.data.edges}
            hopMap={hopMap}
            rootAssetRef={query.data.root_asset_ref}
            selectedAssetRef={selectedRef}
            onSelectNode={handleSelect}
          />

          {selectedNode ? (
            <div className="rounded-lg border border-border bg-surface-1 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <GraphNodeKindBadge kind={selectedNode.kind} />
                  <span className="font-semibold text-foreground">
                    {selectedNode.name}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedNode.rack_id && selectedNode.asset_id ? (
                    <Link
                      href={`/monitoring/${encodeURIComponent(selectedNode.rack_id)}/${encodeURIComponent(selectedNode.asset_id)}`}
                      className="inline-flex items-center gap-1 rounded border border-border bg-surface-2 px-2 py-0.5 text-xs font-medium text-primary hover:border-primary/50"
                    >
                      <span>Open Monitoring</span>
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  ) : null}
                  <CopyableUserId value={selectedNode.asset_ref} size="xs" />
                </div>
              </div>
              <dl className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono">
                <div>
                  <dt className="text-muted-foreground">Lifecycle</dt>
                  <dd className="text-foreground">
                    {selectedNode.lifecycle_state ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Hostname</dt>
                  <dd className="text-foreground">
                    {selectedNode.hostname ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Agent ID</dt>
                  <dd className="text-foreground">
                    {selectedNode.agent_id ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Site / Room</dt>
                  <dd className="text-foreground">
                    {[selectedNode.site_id, selectedNode.room_id]
                      .filter(Boolean)
                      .join(' / ') || '—'}
                  </dd>
                </div>
              </dl>
              {selectedNode.labels &&
              Object.keys(selectedNode.labels).length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-border pt-2.5">
                  {Object.entries(selectedNode.labels).map(([key, value]) => (
                    <span
                      key={key}
                      className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-foreground"
                    >
                      <span className="text-muted-foreground">{key}=</span>
                      {value}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="overflow-hidden rounded-lg border border-border bg-surface-1">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-surface-2 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-3 py-2">Hop</th>
                  <th className="px-3 py-2">Kind</th>
                  <th className="px-3 py-2">Node</th>
                  <th className="px-3 py-2">Asset Ref</th>
                  <th className="px-3 py-2">Edges</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {query.data.impacted_nodes.map(({ node, hop_distance }) => {
                  const connectedEdges = query.data.edges.filter(
                    (e) =>
                      e.src_asset_ref === node.asset_ref ||
                      e.dst_asset_ref === node.asset_ref
                  );
                  return (
                    <tr
                      key={node.asset_ref}
                      onClick={() => handleSelect(node.asset_ref)}
                      className={`cursor-pointer transition-colors ${
                        selectedRef === node.asset_ref
                          ? 'bg-primary/10'
                          : 'hover:bg-surface-2/60'
                      }`}
                    >
                      <td className="px-3 py-2 font-mono tabular-nums text-foreground">
                        {hop_distance}
                      </td>
                      <td className="px-3 py-2">
                        <GraphNodeKindBadge kind={node.kind} />
                      </td>
                      <td className="px-3 py-2 font-medium text-foreground">
                        {node.name}
                      </td>
                      <td className="px-3 py-2 font-mono text-muted-foreground">
                        {node.asset_ref}
                      </td>
                      <td className="px-3 py-2 font-mono text-muted-foreground">
                        {connectedEdges.length > 0
                          ? connectedEdges
                              .slice(0, 2)
                              .map(
                                (e) =>
                                  `${GRAPH_EDGE_KIND_LABEL[e.kind]} (${GRAPH_EDGE_EVIDENCE_LABEL[e.evidence]})`
                              )
                              .join(', ')
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
