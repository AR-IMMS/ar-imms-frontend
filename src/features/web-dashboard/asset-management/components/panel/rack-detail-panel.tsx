'use client';

import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Cpu,
  CpuIcon,
  Pencil,
  QrCode,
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
    : 'Unplaced (in drawer)';

  return (
    <>
      <div className="absolute inset-y-0 right-0 z-30 flex w-full max-w-md justify-end pointer-events-none">
        <div className="glass light:bg-muted/90 light:border-2 light:border-l-primary/50 relative h-full w-full max-w-md overflow-y-auto border-l border-cyan/20 p-6 pb-16 pointer-events-auto">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="label-mono light:text-primary light:font-bold text-[10px] text-cyan-ice uppercase tracking-wider">
                  RACK DETAIL PROFILE
                </div>
                {rack ? (
                  <>
                    <div className="title-display mt-1 text-lg text-foreground truncate">
                      {rack.name}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="font-mono text-xs text-muted-foreground/60">
                        RACK ID:
                      </span>
                      <CopyableUserId value={rack.id} />
                    </div>
                  </>
                ) : (
                  <div className="mt-2 space-y-2" aria-busy="true">
                    <div className="h-6 w-44 rounded bg-white/5 light:bg-black/5 animate-pulse" />
                    <div className="h-4 w-36 rounded bg-white/5 light:bg-black/5 animate-pulse" />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1">
                {canManageAssets && (
                  <>
                    <button
                      type="button"
                      disabled={!rack}
                      onClick={() => setIsQrOpen(true)}
                      aria-label="Manage rack QR"
                      title="Manage rack QR"
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-cyan disabled:opacity-40"
                    >
                      <QrCode className="size-4" />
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
                      aria-label="Relocate rack"
                      title="Relocate rack"
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-cyan disabled:opacity-40"
                    >
                      <ArrowLeftRight className="size-4" />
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
                      aria-label="Edit rack"
                      title="Edit rack"
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-cyan disabled:opacity-40"
                    >
                      <Pencil className="size-4" />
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
                      aria-label="Unplace rack"
                      title="Unplace rack to drawer"
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-amber disabled:opacity-35"
                    >
                      <Unlink className="size-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close rack panel"
                  className="rounded p-1 hover:bg-white/5 cursor-pointer"
                >
                  <X className="size-4 text-muted-foreground" />
                </button>
              </div>
            </div>

            {rackQuery.isError && (
              <div className="rounded-lg border border-critical/30 bg-critical/5 p-3 text-xs text-critical">
                Could not load rack details.{' '}
                <button
                  type="button"
                  onClick={() => rackQuery.refetch()}
                  className="underline underline-offset-2"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Physical Information */}
            <div className="panel light:bg-secondary p-3 space-y-2.5 flex flex-col">
              <div className="font-bold text-xs text-cyan-ice uppercase py-1">
                PHYSICAL INFORMATION
              </div>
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
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2">
              <Stat
                icon={<Cpu className="size-3.5 text-purple" />}
                label="TOTAL NODES"
                value={sortedNodes.length.toString()}
                themeConfig="light:bg-secondary"
              />
              <Stat
                icon={<CpuIcon className="size-3.5 text-neon-green" />}
                label="ACTIVE"
                value={activeCount.toString()}
                themeConfig="light:bg-secondary"
              />
              <Stat
                icon={<StoreIcon className="size-3.5 text-cyan" />}
                label="FREE SLOTS"
                value={rack ? availableSlots.toString() : '–'}
                themeConfig="light:bg-secondary"
              />
            </div>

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
        </div>
      </div>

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
    <div className="flex items-center justify-between gap-4">
      <div className="text-[11px] label-mono uppercase text-muted-foreground">
        {label}
      </div>
      <div className="text-xs font-mono font-semibold tabular-nums text-foreground/85 truncate text-right">
        {value}
      </div>
    </div>
  );
}
