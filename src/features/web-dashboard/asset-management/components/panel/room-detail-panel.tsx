'use client';

import { X, Pencil, Archive, Server, Grid3x3, Route } from 'lucide-react';
import { useAssetStore } from '../../hooks/useAssetStore';
import { useRoomMapWithEtag } from '../../hooks/useRoomMapWithEtag';
import Stat from '@/components/common/stat';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';
import { ROOM_STATUS_COLOR } from '../../lib/constant';
import { formatRoomSize, mmToMetres } from '../../lib/utils/room-format';

interface RoomDetailPanelProps {
  onClose: () => void;
}

export function RoomDetailPanel({ onClose }: RoomDetailPanelProps) {
  const selectedRoomId = useAssetStore((s) => s.selectedRoomId);
  const selectedSiteId = useAssetStore((s) => s.selectedSiteId);
  const isWalkwayEditMode = useAssetStore((s) => s.isWalkwayEditMode);
  const setIsWalkwayEditMode = useAssetStore((s) => s.setIsWalkwayEditMode);
  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);
  const setRoomModalState = useAssetStore((s) => s.setRoomModalState);
  const setRetireRoomModalState = useAssetStore(
    (s) => s.setRetireRoomModalState
  );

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
    <div className="absolute inset-y-0 right-0 z-30 flex w-full max-w-md justify-end pointer-events-none">
      <div className="glass light:bg-muted/90 light:border-2 light:border-l-primary/50 relative h-full w-full max-w-md overflow-y-auto border-l border-cyan/20 p-6 pb-16 pointer-events-auto">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="label-mono light:text-primary light:font-bold text-[10px] text-cyan-ice uppercase tracking-wider">
                ROOM PROFILE
              </div>
              {room ? (
                <>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="title-display text-lg text-foreground truncate">
                      {room.name}
                    </div>
                    <span
                      className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 text-[9px] font-bold ${ROOM_STATUS_COLOR[room.status]}`}
                    >
                      {room.status}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="font-mono text-xs text-muted-foreground/60 light:text-muted-foreground/80 light:font-semibold">
                      ROOM ID{': '}
                    </span>
                    <CopyableUserId value={room.id} />
                  </div>
                </>
              ) : (
                <div className="mt-2 space-y-2" aria-busy="true">
                  <div className="h-6 w-48 rounded bg-white/5 light:bg-black/5 animate-pulse" />
                  <div className="h-4 w-40 rounded bg-white/5 light:bg-black/5 animate-pulse" />
                </div>
              )}
            </div>
            <div className="flex items-center gap-1">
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
                aria-label="Edit room"
                title="Edit room"
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-cyan disabled:opacity-40"
              >
                <Pencil className="size-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  room &&
                  setRetireRoomModalState({
                    roomId: room.id,
                    roomName: room.name,
                    activeRackCount: capacity?.active_rack_count ?? 0,
                  })
                }
                disabled={!room || !roomMap || isRetired}
                aria-label="Retire room"
                title="Retire room"
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-red-400 disabled:opacity-40"
              >
                <Archive className="size-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="rounded p-1 hover:bg-white/5 cursor-pointer"
              >
                <X className="size-4 text-muted-foreground" />
              </button>
            </div>
          </div>

          {isRetired && (
            <p className="rounded-lg border border-critical/30 bg-critical/5 p-3 text-xs text-critical">
              This room is retired. It stays readable for history but cannot be
              edited or receive racks.
            </p>
          )}

          {roomQuery.isError && (
            <div className="rounded-lg border border-critical/30 bg-critical/5 p-3 text-xs text-critical">
              Could not load this room.{' '}
              <button
                type="button"
                onClick={() => roomQuery.refetch()}
                className="underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2">
            <Stat
              icon={<Server className="size-3 text-emerald-400" />}
              label="RACKS"
              value={capacity ? capacity.active_rack_count.toString() : '–'}
              themeConfig="light:bg-secondary"
            />
            <Stat
              icon={<Grid3x3 className="size-3 text-cyan-ice" />}
              label="FREE CELLS"
              value={capacity ? capacity.free_rack_cells.toString() : '–'}
              themeConfig="light:bg-secondary"
            />
            <Stat
              icon={<Route className="size-3 text-amber" />}
              label="WALKWAYS"
              value={roomMap ? roomMap.walkway_cells.length.toString() : '–'}
              themeConfig="light:bg-secondary"
            />
          </div>

          {/* Floor capacity */}
          <div className="panel light:bg-secondary p-3 space-y-3">
            <div className="flex items-center justify-between font-bold text-xs text-muted-foreground">
              <span>FLOOR USAGE</span>
              <span className="text-cyan text-sm tabular-nums">
                {usagePercent}%
              </span>
            </div>
            <div
              className="h-1.5 w-full bg-[#0B1020] rounded-full overflow-hidden border border-[#25304A]"
              role="progressbar"
              aria-valuenow={usagePercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Floor usage"
            >
              <div
                className="h-full bg-cyan rounded-full transition-all duration-300"
                style={{ width: `${usagePercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] tabular-nums text-muted-foreground/85 light:font-semibold light:text-muted-foreground">
              <span>
                {capacity?.active_rack_count ?? 0} /{' '}
                {capacity?.rack_capacity_cells ?? 0} rack cells
              </span>
              <span>Layout rev. {roomMap?.layout_revision ?? '–'}</span>
            </div>
          </div>

          {/* Specs */}
          <div className="panel light:bg-secondary p-3 space-y-2.5">
            <div className="font-bold text-xs text-cyan-ice uppercase py-1">
              DIMENSIONS & GRID
            </div>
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
          </div>

          {/* Walkway editing toggle */}
          <div className="flex items-center justify-between gap-3 panel light:bg-secondary p-3">
            <div className="text-xs">
              <div className="font-semibold text-foreground">Walkways</div>
              <div className="text-[11px] text-muted-foreground">
                Edit mode is {isWalkwayEditMode ? 'on' : 'off'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsWalkwayEditMode(!isWalkwayEditMode)}
              disabled={!room || isRetired}
              aria-pressed={isWalkwayEditMode}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors duration-150 disabled:opacity-40 ${
                isWalkwayEditMode
                  ? 'border-cyan/50 bg-cyan/10 text-cyan'
                  : 'border-border text-foreground hover:border-cyan/40'
              }`}
            >
              {isWalkwayEditMode ? 'Stop editing' : 'Edit walkways'}
            </button>
          </div>

          {/* Placed racks */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 font-bold text-xs text-muted-foreground border-b border-[#25304A]/70 pb-1">
              <Server className="size-3 text-emerald-400" />
              PLACED RACKS ({roomMap?.racks.length ?? 0})
            </div>
            {isMapLoading ? (
              <div className="space-y-2" aria-busy="true">
                {[0, 1].map((i) => (
                  <div
                    key={i}
                    className="h-12 rounded-lg bg-white/5 light:bg-black/5 animate-pulse"
                  />
                ))}
              </div>
            ) : !roomMap || roomMap.racks.length === 0 ? (
              <div className="panel light:bg-secondary p-4 text-center text-xs text-muted-foreground">
                No racks placed in this room yet.
              </div>
            ) : (
              <ul className="space-y-1.5">
                {roomMap.racks.map((rack) => (
                  <li key={rack.rack_id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRackId(rack.rack_id);
                        setActivePanelType('rack');
                      }}
                      className="panel light:bg-primary flex w-full items-center justify-between gap-3 p-3 text-left text-xs transition-colors duration-150 hover:border-cyan/40 hover:bg-cyan/5 hover:light:bg-primary/80"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-mono font-semibold text-foreground/90 light:text-background">
                          {rack.name}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-muted-foreground/70 light:text-background/80">
                          {rack.location_label}
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono text-[10px] tabular-nums text-muted-foreground/70 light:text-background/80">
                        <div>{rack.u_capacity}U</div>
                        <div>{rack.rotation}°</div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="text-[11px] label-mono uppercase text-muted-foreground">
        {label}
      </div>
      <div className="text-xs font-semibold tabular-nums text-foreground/80 text-right">
        {value}
      </div>
    </div>
  );
}
