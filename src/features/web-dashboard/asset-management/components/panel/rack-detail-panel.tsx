'use client';

import { useMemo, useState } from 'react';
import { Cpu, CpuIcon, Server, StoreIcon, X } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { SpecRow } from '@/components/common/spec-row';
import Stat from '@/components/common/stat';
import {
  useAssetListQuery,
  useRackLocationHistoryQuery,
  useRackQuery,
} from '@/hooks/asset/use-asset-queries';
import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';
import { useActiveQrMapping } from '../../hooks/useActiveQrMapping';
import { useAssetStore } from '../../hooks/useAssetStore';
import { useAssetPermissions } from '../../hooks/useAssetPermissions';
import {
  ASSET_PAGE_SIZE_MAX,
  RACK_ROTATION_LABEL,
  RACK_STATUS_LABEL,
} from '../../lib/constant';
import { formatCellLabel } from '../../lib/utils/room-grid';
import AssetQrModal from '../modal/asset-qr-modal';
import { DetailSection } from './detail-section';
import { RackDetailActions } from './rack-detail-actions';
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
  const setPurgeModalState = useAssetStore((s) => s.setPurgeModalState);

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
  const { mapping: qrMapping, isLoading: isQrLoading } = useActiveQrMapping(
    'rack',
    rackId
  );

  const sortedNodes = useMemo(() => {
    const items = assetsQuery.data?.data ?? [];
    return [...items].sort((a, b) => {
      const posA = a.current_placement?.u_position ?? 0;
      const posB = b.current_placement?.u_position ?? 0;
      return posB - posA;
    });
  }, [assetsQuery.data]);

  if (!selectedRackId) return null;

  const isRetired = rack?.status === 'RETIRED';
  const activeCount = sortedNodes.filter(
    (n) => n.lifecycle_state === 'ACTIVE'
  ).length;
  const availableSlots = rack
    ? Math.max(0, rack.u_capacity - sortedNodes.length)
    : 0;
  const locationText = rack?.current_location
    ? `${roomQuery.data?.data.name ?? 'Room'} · ${formatCellLabel(rack.current_location.column, rack.current_location.row)} · ${RACK_ROTATION_LABEL[rack.current_location.rotation]}`
    : 'N/A';

  return (
    <>
      <aside
        aria-label="Rack details"
        className="absolute inset-y-0 right-0 z-30 flex h-full w-full max-w-[380px] flex-col overflow-hidden border-l border-border bg-background shadow-xl xl:static xl:z-auto xl:w-[380px] xl:shrink-0 xl:shadow-none"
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
                  <div className="mt-1.5 flex items-center gap-2">
                    <h2 className="truncate text-base font-semibold text-foreground text-balance">
                      {rack.name}
                    </h2>
                  </div>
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
            <RackDetailActions
              rack={rack}
              isRetired={isRetired}
              placedNodeCount={sortedNodes.length}
              onOpenQr={() => setIsQrOpen(true)}
              onEdit={() =>
                rack &&
                setCreateEditRackModal({ isOpen: true, rackId: rack.id })
              }
              onRelocate={() =>
                rack &&
                setRelocateRackModalState({ isOpen: true, rackId: rack.id })
              }
              onUnplace={() =>
                rack?.current_location &&
                setLifecycleModalState({
                  entityType: 'rack',
                  entityId: rack.id,
                  action: 'unplace-rack',
                  displayName: rack.name,
                  roomId: rack.current_location.room_id,
                })
              }
              onRetire={() =>
                rack &&
                setLifecycleModalState({
                  entityType: 'rack',
                  entityId: rack.id,
                  action: 'retire-rack',
                  displayName: rack.name,
                  isPlaced: Boolean(rack.current_location),
                  placedNodeCount: sortedNodes.length,
                  roomId: rack.current_location?.room_id,
                })
              }
              onRestore={() =>
                rack &&
                setLifecycleModalState({
                  entityType: 'rack',
                  entityId: rack.id,
                  action: 'unretire-rack',
                  displayName: rack.name,
                })
              }
              onDelete={() =>
                rack &&
                setPurgeModalState({
                  entityType: 'rack',
                  entityId: rack.id,
                  displayName: rack.name,
                  roomId: rack.current_location?.room_id ?? null,
                  isPlaced: Boolean(rack.current_location),
                  placedNodeCount: sortedNodes.length,
                })
              }
            />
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
          <div className="grid grid-cols-3 gap-2 mb-2">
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

          <div className="grid grid-cols-2 gap-2">
            <Stat
              label="Rack Status"
              value={rack?.status ?? 'UNKNOWN'}
              mono
              tone={
                rack ? RACK_STATUS_LABEL[rack.status] : 'text-muted-foreground'
              }
            />
            <Stat
              label="QR mapping"
              value={isQrLoading ? '…' : qrMapping ? 'ACTIVE' : 'UNMAPPED'}
              mono
              tone={qrMapping ? 'text-neon-green' : 'text-muted-foreground'}
            />
          </div>

          {/* Physical Information Module */}
          <DetailSection title="Physical information">
            <dl className="divide-y divide-border">
              <SpecRow label="Location" value={locationText} mono wrap />
              <SpecRow
                label="Location label"
                value={rack?.location_label ?? 'Archived'}
                mono
              />
              <SpecRow
                label="U Capacity"
                value={rack ? `${rack.u_capacity}U` : '–'}
                mono
              />
              <SpecRow
                label="Occupied"
                value={
                  rack ? `${sortedNodes.length} / ${rack.u_capacity}U` : '–'
                }
                mono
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
            isRetired,
          }}
          onClose={() => setIsQrOpen(false)}
        />
      )}
    </>
  );
}
