'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ArrowLeft, Plus, RefreshCw } from 'lucide-react';
import {
  useDefaultDataCenterQuery,
  useRoomsQuery,
  useSitesQuery,
} from '@/hooks/asset/use-asset-topology-queries';
import { useDeleteAssetGraphRelationMutation } from '@/hooks/asset-graph/use-asset-graph-mutations';
import { useAssetGraphSnapshotQuery } from '@/hooks/asset-graph/use-asset-graph-queries';
import { useIncidentPermissions } from '@/hooks/incidents/use-incident-permissions';
import type { GraphEdge, GraphNode } from '@/types/asset-graph';
import { INCIDENT_ROUTES } from '../../lib/incident-constants';
import {
  formatUtcTimestamp,
  shortDigest,
  toUtcIsoFromLocalDatetime,
} from '../../lib/incident-formatters';
import {
  IncidentErrorState,
  IncidentTableSkeleton,
} from '../shared/incident-state-views';
import { AssetGraphSnapshotTables } from './asset-graph-snapshot-tables';
import { BlastRadiusExplorer } from './blast-radius-explorer';
import { CreateAssetRelationModal } from './create-relation-modal';

const EMPTY_NODES: GraphNode[] = [];
const EMPTY_EDGES: GraphEdge[] = [];

export default function AssetGraphWorkspaceView() {
  const searchParams = useSearchParams();
  const permissions = useIncidentPermissions();
  const [siteId, setSiteId] = useState(() => searchParams.get('site_id') ?? '');
  const [roomId, setRoomId] = useState(() => searchParams.get('room_id') ?? '');
  const [atLocal, setAtLocal] = useState('');
  const [selectedRootRef, setSelectedRootRef] = useState<string | null>(
    () => searchParams.get('root') || null
  );
  const [createOpen, setCreateOpen] = useState(false);

  const dcQuery = useDefaultDataCenterQuery(permissions.canReadAssetGraph);
  const dcId = dcQuery.data?.data?.id ?? '';
  const sitesQuery = useSitesQuery(dcId, undefined, Boolean(dcId));
  const roomsQuery = useRoomsQuery(siteId, undefined, Boolean(siteId));

  const siteOptions = useMemo(
    () => sitesQuery.data?.data ?? [],
    [sitesQuery.data?.data]
  );
  const roomOptions = useMemo(
    () => roomsQuery.data?.data ?? [],
    [roomsQuery.data?.data]
  );

  const snapshotParams = useMemo(() => {
    const atIso = toUtcIsoFromLocalDatetime(atLocal);
    return {
      ...(siteId.trim() ? { site_id: siteId.trim() } : {}),
      ...(roomId.trim() ? { room_id: roomId.trim() } : {}),
      ...(atIso ? { at: atIso } : {}),
    };
  }, [atLocal, roomId, siteId]);

  const snapshotQuery = useAssetGraphSnapshotQuery(
    snapshotParams,
    permissions.canReadAssetGraph
  );
  const deleteRelationMutation = useDeleteAssetGraphRelationMutation();

  const nodes = snapshotQuery.data?.nodes ?? EMPTY_NODES;
  const edges = snapshotQuery.data?.edges ?? EMPTY_EDGES;
  const activeRootRef = selectedRootRef ?? nodes[0]?.asset_ref ?? null;

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
        <div className="flex items-center gap-3">
          {permissions.canReadIncidents ? (
            <Link
              href={INCIDENT_ROUTES.queue}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-3"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Incidents</span>
            </Link>
          ) : null}
          <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
            Asset Dependency Graph
          </h1>
          {snapshotQuery.data ? (
            <span className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
              v:{shortDigest(snapshotQuery.data.graph_version)} ·{' '}
              {formatUtcTimestamp(snapshotQuery.data.generated_at)}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {permissions.canManageAssetGraph ? (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Declare Relation</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void snapshotQuery.refetch()}
            disabled={snapshotQuery.isFetching}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground hover:bg-surface-3 disabled:opacity-50"
          >
            <RefreshCw
              className={`size-3.5 ${snapshotQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
        <div className="flex flex-wrap items-center gap-2">
          {siteOptions.length > 0 ? (
            <select
              aria-label="Filter graph by site"
              value={siteId}
              onChange={(e) => {
                setSiteId(e.target.value);
                setRoomId('');
              }}
              className="h-9 rounded-md border border-input bg-surface-1 px-2.5 text-xs text-foreground"
            >
              <option value="">Site: All</option>
              {siteOptions.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              aria-label="Filter graph by site_id"
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              placeholder="site_id…"
              className="h-9 w-40 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground"
            />
          )}

          {roomOptions.length > 0 ? (
            <select
              aria-label="Filter graph by room"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="h-9 rounded-md border border-input bg-surface-1 px-2.5 text-xs text-foreground"
            >
              <option value="">Room: All</option>
              {roomOptions.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              aria-label="Filter graph by room_id"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              placeholder="room_id…"
              className="h-9 w-40 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground"
            />
          )}

          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Snapshot at (Local → UTC):</span>
            <input
              type="datetime-local"
              value={atLocal}
              onChange={(e) => setAtLocal(e.target.value)}
              className="h-9 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground"
            />
          </label>
          <select
            aria-label="Select blast radius root node"
            value={activeRootRef ?? ''}
            onChange={(e) => setSelectedRootRef(e.target.value || null)}
            className="h-9 min-w-60 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground"
          >
            <option value="">Select root node for blast radius…</option>
            {nodes.map((node) => (
              <option key={node.asset_ref} value={node.asset_ref}>
                [{node.kind}] {node.name} ({node.asset_ref})
              </option>
            ))}
          </select>
        </div>

        {snapshotQuery.isError ? (
          <IncidentErrorState
            error={snapshotQuery.error}
            fallbackMessage="Unable to load Asset Graph snapshot."
            onRetry={() => void snapshotQuery.refetch()}
            isRetrying={snapshotQuery.isFetching}
          />
        ) : snapshotQuery.isLoading ? (
          <IncidentTableSkeleton rows={5} />
        ) : (
          <>
            <BlastRadiusExplorer
              rootAssetRef={activeRootRef}
              onSelectAssetRef={setSelectedRootRef}
            />

            <AssetGraphSnapshotTables
              nodes={nodes}
              edges={edges}
              canManageAssetGraph={permissions.canManageAssetGraph}
              isDeleting={deleteRelationMutation.isPending}
              onDeleteRelation={(relationId) =>
                deleteRelationMutation.mutate(relationId)
              }
              onSelectRootRef={setSelectedRootRef}
            />
          </>
        )}
      </div>

      {createOpen ? (
        <CreateAssetRelationModal
          nodes={nodes}
          defaultSourceRef={activeRootRef}
          onClose={() => setCreateOpen(false)}
        />
      ) : null}
    </div>
  );
}
