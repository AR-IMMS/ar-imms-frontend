'use client';

import {
  Archive,
  Grid3x3,
  Pencil,
  RotateCcw,
  Route,
  Server,
  X,
} from 'lucide-react';
import { useAssetStore } from '../../hooks/useAssetStore';
import { useAssetPermissions } from '../../hooks/useAssetPermissions';
import { useRoomMapWithEtag } from '../../hooks/useRoomMapWithEtag';
import Stat from '@/components/common/stat';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';
import { ROOM_STATUS_COLOR } from '../../lib/constant';
import { formatRoomSize, mmToMetres } from '../../lib/utils/room-format';
import { DetailSection } from './detail-section';
import { RoomPlacedRacksSection } from './room-placed-racks-section';

interface RoomDetailPanelProps {
  onClose: () => void;
}

export function RoomDetailPanel({ onClose }: RoomDetailPanelProps) {
  const selectedRoomId = useAssetStore((s) => s.selectedRoomId);
  const selectedSiteId = useAssetStore((s) => s.selectedSiteId);
  const isWalkwayEditMode = useAssetStore((s) => s.isWalkwayEditMode);
  const setIsWalkwayEditMode = useAssetStore((s) => s.setIsWalkwayEditMode);
  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setSelectedAssetId = useAssetStore((s) => s.setSelectedAssetId);
  const setSelectedNodeCode = useAssetStore((s) => s.setSelectedNodeCode);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);
  const setRoomModalState = useAssetStore((s) => s.setRoomModalState);
  const setRetireRoomModalState = useAssetStore(
    (s) => s.setRetireRoomModalState
  );
  const setLifecycleModalState = useAssetStore((s) => s.setLifecycleModalState);
  const { canManageAssets } = useAssetPermissions();

  const roomId = selectedRoomId ?? '';
  const roomQuery = useRoomQuery(roomId, !!roomId);
  const { roomMap, isLoading: isMapLoading } = useRoomMapWithEtag(
    roomId,
    !!roomId
  );

  const room = roomQuery.data?.data;
  const isRetired = room?.status === 'RETIRED';

  if (!selectedRoomId) return null;

  const capacity = roomMap?.capacity;
  const usagePercent =
    capacity && capacity.rack_capacity_cells > 0
      ? Math.min(
          100,
          Math.round(
            (capacity.active_rack_count / capacity.rack_capacity_cells) * 100
          )
        )
      : 0;

  return (
    <aside
      aria-label="Room details"
      className="fixed inset-y-0 right-0 z-30 flex h-full w-full max-w-[380px] flex-col overflow-hidden border-l border-border bg-background shadow-xl xl:static xl:z-auto xl:w-[380px] xl:shrink-0 xl:shadow-none"
    >
      {/* Sticky Entity Header */}
      <div className="shrink-0 space-y-3.5 border-b border-border bg-surface-1 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded border border-entity-room/30 bg-entity-room/10 px-1.5 py-0.5 font-mono text-xs font-semibold uppercase text-entity-room">
              <Grid3x3 className="size-3" aria-hidden="true" />
              Room
            </span>
            {room ? (
              <>
                <div className="mt-1.5 flex items-center gap-2">
                  <h2 className="truncate text-base font-semibold text-foreground text-balance">
                    {room.name}
                  </h2>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-xs font-medium ${ROOM_STATUS_COLOR[room.status]}`}
                  >
                    {room.status}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">ID</span>
                  <CopyableUserId value={room.id} />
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
            aria-label="Close panel"
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Action Strip */}
        {canManageAssets && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setRoomModalState({
                  isOpen: true,
                  mode: 'edit',
                  siteId: room?.site_id ?? selectedSiteId ?? '',
                  roomId: selectedRoomId,
                })
              }
              disabled={!room || isRetired}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setIsWalkwayEditMode(!isWalkwayEditMode)}
              disabled={!room || isRetired}
              aria-pressed={isWalkwayEditMode}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                isWalkwayEditMode
                  ? 'border-amber/50 bg-amber/15 text-amber'
                  : 'border-border bg-surface-2 text-foreground hover:border-primary/50'
              }`}
            >
              <Route className="size-3.5" aria-hidden="true" />
              <span>{isWalkwayEditMode ? 'Stop editing' : 'Walkways'}</span>
            </button>
            {isRetired ? (
              <button
                type="button"
                aria-label="Restore room"
                title="Restore room"
                disabled={!room}
                onClick={() =>
                  room &&
                  setLifecycleModalState({
                    entityType: 'room',
                    entityId: room.id,
                    action: 'unretire-room',
                    displayName: room.name,
                    siteId: room.site_id,
                  })
                }
                className="ml-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-neon-green/35 bg-neon-green/10 px-2.5 text-xs font-medium text-neon-green transition-colors hover:bg-neon-green/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Restore</span>
              </button>
            ) : (
              <button
                type="button"
                aria-label="Retire room"
                onClick={() =>
                  room &&
                  setRetireRoomModalState({
                    roomId: room.id,
                    roomName: room.name,
                    activeRackCount: capacity?.active_rack_count ?? 0,
                  })
                }
                disabled={!room || !roomMap}
                className="ml-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-critical/35 bg-critical/10 px-2.5 text-xs font-medium text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <Archive className="size-3.5" aria-hidden="true" />
                <span>Retire</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Scrollable Recessed Body */}
      <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
        {isRetired && (
          <p className="rounded-lg border border-critical/30 bg-critical/10 p-3 text-xs leading-relaxed text-critical">
            This room is retired. It stays readable for history but cannot be
            edited or receive racks.
          </p>
        )}

        {roomQuery.isError && (
          <div className="rounded-lg border border-critical/30 bg-critical/10 p-3 text-xs text-critical">
            Could not load this room.{' '}
            <button
              type="button"
              onClick={() => roomQuery.refetch()}
              className="font-medium underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          <Stat
            icon={<Server className="size-3.5 text-entity-rack" />}
            label="Racks"
            value={capacity ? capacity.active_rack_count.toString() : '–'}
          />
          <Stat
            icon={<Grid3x3 className="size-3.5 text-entity-room" />}
            label="Free cells"
            value={capacity ? capacity.free_rack_cells.toString() : '–'}
          />
          <Stat
            icon={<Route className="size-3.5 text-amber" />}
            label="Walkways"
            value={roomMap ? roomMap.walkway_cells.length.toString() : '–'}
          />
        </div>

        {/* Floor usage CAD Module */}
        <DetailSection
          title="Floor usage"
          rightSlot={
            <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
              {usagePercent}%
            </span>
          }
        >
          <div className="space-y-2 p-3.5">
            <div
              className="h-2 w-full overflow-hidden rounded-full border border-border bg-surface-2"
              role="progressbar"
              aria-valuenow={usagePercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Floor usage"
            >
              <div
                className="h-full w-full origin-left rounded-full bg-entity-rack transition-transform duration-200"
                style={{ transform: `scaleX(${usagePercent / 100})` }}
              />
            </div>
            <div className="flex items-center justify-between font-mono text-xs tabular-nums text-muted-foreground">
              <span>
                {capacity?.active_rack_count ?? 0} /{' '}
                {capacity?.rack_capacity_cells ?? 0} rack cells
              </span>
              <span>Rev. {roomMap?.layout_revision ?? '–'}</span>
            </div>
          </div>
        </DetailSection>

        {/* Dimensions & Grid Spec Module */}
        <DetailSection title="Dimensions & grid">
          <dl className="divide-y divide-border">
            <SpecRow
              label="Room size"
              value={
                room
                  ? `${formatRoomSize(room.width_mm, room.depth_mm)} (${room.width_mm} × ${room.depth_mm} mm)`
                  : '–'
              }
            />
            <SpecRow
              label="Grid snap"
              value={
                room
                  ? `${room.grid_snap_mm} mm (${mmToMetres(room.grid_snap_mm)})`
                  : '–'
              }
            />
            <SpecRow
              label="Grid"
              value={
                roomMap
                  ? `${roomMap.grid.columns} × ${roomMap.grid.rows} cells`
                  : '–'
              }
            />
            <SpecRow
              label="Origin"
              value={roomMap ? roomMap.grid.origin : '–'}
            />
          </dl>
        </DetailSection>

        <RoomPlacedRacksSection
          racks={roomMap?.racks ?? []}
          isLoading={isMapLoading}
          onSelectRack={(rackId) => {
            setSelectedAssetId(null);
            setSelectedNodeCode(null);
            setSelectedRackId(rackId);
            setActivePanelType('rack');
          }}
        />
      </div>
    </aside>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-mono font-medium tabular-nums text-foreground">
        {value}
      </dd>
    </div>
  );
}
