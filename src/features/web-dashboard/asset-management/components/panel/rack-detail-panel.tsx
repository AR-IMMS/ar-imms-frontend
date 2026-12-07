'use client';

import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Cpu,
  CpuIcon,
  Pencil,
  QrCode,
  Server,
  StoreIcon,
  Unlink,
  X,
} from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import Stat from '@/components/common/stat';
import {
  useAssetListQuery,
  useRackLocationHistoryQuery,
  useRackQuery,
} from '@/hooks/asset/use-asset-queries';
import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';
import { useAssetStore } from '../../hooks/useAssetStore';
import { useAssetPermissions } from '../../hooks/useAssetPermissions';
import { ASSET_PAGE_SIZE_MAX, RACK_ROTATION_LABEL } from '../../lib/constant';
import { formatCellLabel } from '../../lib/utils/room-grid';
import AssetQrModal from '../modal/asset-qr-modal';
import { DetailSection } from './detail-section';
import { RackHistoryList } from './rack-history-list';
import { RackPlacedNodes } from './rack-placed-nodes';

interface RackDetailPanelProps {
  onClose: () => void;
}

export function RackDetailPanel({ onClose }: RackDetailPanelProps) {
  const [isQrOpen, setIsQrOpen] = useState(false);
  const { canManageAssets } = useAssetPermissions();

  const selectedRackId = useAssetStore((s) => s.selectedRackId);
  const setSelectedAssetId = useAssetStore((s) => s.setSelectedAssetId);
  const setSelectedNodeCode = useAssetStore((s) => s.setSelectedNodeCode);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);
  const setCreateEditRackModal = useAssetStore((s) => s.setCreateEditRackModal);
  const setRelocateRackModalState = useAssetStore(
    (s) => s.setRelocateRackModalState
  );
  const setLifecycleModalState = useAssetStore((s) => s.setLifecycleModalState);

  const rackId = selectedRackId ?? '';
  const rackQuery = useRackQuery(rackId, !!rackId);
  const rack = rackQuery.data?.data;

  const roomId = rack?.current_location?.room_id ?? '';
  const roomQuery = useRoomQuery(roomId, !!roomId);
  const assetsQuery = useAssetListQuery(
    { rack_id: rackId, page_size: ASSET_PAGE_SIZE_MAX },
    !!rackId
  );
  const historyQuery = useRackLocationHistoryQuery(rackId, !!rackId);

  const sortedNodes = useMemo(() => {
    const items = assetsQuery.data?.data ?? [];
    return [...items].sort((a, b) => {
      const posA = a.current_placement?.u_position ?? 0;
      const posB = b.current_placement?.u_position ?? 0;
      return posB - posA;
    });
  }, [assetsQuery.data]);

  if (!selectedRackId) return null;

  const activeCount = sortedNodes.filter(
    (n) => n.lifecycle_state === 'ACTIVE'
  ).length;
  const availableSlots = rack
    ? Math.max(0, rack.u_capacity - sortedNodes.length)
    : 0;
  const locationText = rack?.current_location
    ? `${roomQuery.data?.data.name ?? 'Room'} · ${formatCellLabel(
        rack.current_location.column,
        rack.current_location.row
      )} · ${RACK_ROTATION_LABEL[rack.current_location.rotation]}`
    : 'N/A';

  return (
    <>
      <aside
        aria-label="Rack details"
        className="fixed inset-y-0 right-0 z-30 flex h-full w-full max-w-[380px] flex-col overflow-hidden border-l border-border bg-background shadow-xl xl:static xl:z-auto xl:w-[380px] xl:shrink-0 xl:shadow-none"
      >
        {/* Sticky Entity Header */}
        <div className="shrink-0 space-y-3.5 border-b border-border bg-surface-1 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded border border-entity-rack/30 bg-entity-rack/10 px-1.5 py-0.5 font-mono text-xs font-semibold uppercase text-entity-rack">
                <Server className="size-3" aria-hidden="true" />
                Rack
              </span>
              {rack ? (
                <>
                  <h2 className="mt-1.5 truncate text-base font-semibold text-foreground text-balance">
                    {rack.name}
                  </h2>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-xs text-muted-foreground">ID</span>
                    <CopyableUserId value={rack.id} />
                  </div>
                </>
              ) : (
                <div className="mt-2 space-y-2" aria-busy="true">
                  <div className="h-5 w-44 animate-pulse rounded bg-surface-2" />
                  <div className="h-4 w-36 animate-pulse rounded bg-surface-2" />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close rack panel"
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          {/* Action Strip */}
          {canManageAssets && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={!rack}
                onClick={() => setIsQrOpen(true)}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <QrCode className="size-3.5" aria-hidden="true" />
                {/* <span>QR</span> */}
              </button>
              <button
                type="button"
                disabled={!rack}
                onClick={() =>
                  rack &&
                  setCreateEditRackModal({
                    isOpen: true,
                    rackId: rack.id,
                  })
                }
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                {/* <span>Edit</span> */}
              </button>
              <button
                type="button"
                disabled={!rack}
                onClick={() =>
                  rack &&
                  setRelocateRackModalState({
                    isOpen: true,
                    rackId: rack.id,
                  })
                }
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <ArrowLeftRight className="size-3.5" aria-hidden="true" />
                {/* <span>Relocate</span> */}
              </button>
              <button
                type="button"
                disabled={!rack || !rack.current_location}
                onClick={() =>
                  rack?.current_location &&
                  setLifecycleModalState({
                    entityType: 'rack',
                    entityId: rack.id,
                    action: 'unplace-rack',
                    displayName: rack.name,
                    roomId: rack.current_location.room_id,
                  })
                }
                className="ml-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-amber/35 bg-amber/10 px-2.5 text-xs font-medium text-amber transition-colors hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <Unlink className="size-3.5" aria-hidden="true" />
                <span>Unplace</span>
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Recessed Body */}
        <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
          {rackQuery.isError && (
            <div className="rounded-lg border border-critical/30 bg-critical/10 p-3 text-xs text-critical">
              Could not load rack details.{' '}
              <button
                type="button"
                onClick={() => rackQuery.refetch()}
                className="font-medium underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2">
            <Stat
              icon={<Cpu className="size-3.5 text-entity-node" />}
              label="Nodes"
              value={sortedNodes.length.toString()}
            />
            <Stat
              icon={<CpuIcon className="size-3.5 text-neon-green" />}
              label="Active"
              value={activeCount.toString()}
            />
            <Stat
              icon={<StoreIcon className="size-3.5 text-entity-rack" />}
              label="Free slots"
              value={rack ? availableSlots.toString() : '–'}
            />
          </div>

          {/* Physical Information Module */}
          <DetailSection title="Physical information">
            <dl className="divide-y divide-border">
              <InfoRow label="Location" value={locationText} />
              <InfoRow
                label="Location label"
                value={rack?.location_label ?? 'Unplaced'}
              />
              <InfoRow
                label="U Capacity"
                value={rack ? `${rack.u_capacity}U` : '–'}
              />
              <InfoRow
                label="Occupied"
                value={
                  rack ? `${sortedNodes.length} / ${rack.u_capacity}U` : '–'
                }
              />
            </dl>
          </DetailSection>

          <RackPlacedNodes
            nodes={sortedNodes}
            isLoading={assetsQuery.isLoading}
            onSelectNode={(nodeId) => {
              setSelectedAssetId(nodeId);
              setSelectedNodeCode(nodeId);
              setActivePanelType('node');
            }}
          />

          <RackHistoryList
            locations={historyQuery.data?.data.locations ?? []}
            isLoading={historyQuery.isLoading}
          />
        </div>
      </aside>

      {canManageAssets && isQrOpen && rack && (
        <AssetQrModal
          target={{
            id: rack.id,
            type: 'rack',
            code: rack.id,
            name: rack.name,
          }}
          onClose={() => setIsQrOpen(false)}
        />
      )}
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate text-right font-mono font-medium tabular-nums text-foreground">
        {value}
      </dd>
    </div>
  );
}
