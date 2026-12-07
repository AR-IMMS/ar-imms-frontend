'use client';

import { useMemo } from 'react';
import { X, Server, Layers, Rows3, Pencil, Plus } from 'lucide-react';
import { useAssetStore } from '../../hooks/useAssetStore';
import { useAssetPermissions } from '../../hooks/useAssetPermissions';
import Stat from '@/components/common/stat';
import CopyableUserId from '@/components/common/copyable-user-id';
import {
  useRoomsQuery,
  useSiteQuery,
} from '@/hooks/asset/use-asset-topology-queries';
import { useRackListQuery } from '@/hooks/asset/use-asset-queries';
import { ROOM_STATUS_COLOR } from '../../lib/constant';
import { formatRoomSize } from '../../lib/utils/room-format';

interface SiteDetailPanelProps {
  onClose: () => void;
}

export function SiteDetailPanel({ onClose }: SiteDetailPanelProps) {
  const selectedSiteId = useAssetStore((s) => s.selectedSiteId);
  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
  const setSiteModalState = useAssetStore((s) => s.setSiteModalState);
  const setRoomModalState = useAssetStore((s) => s.setRoomModalState);
  const { canManageAssets } = useAssetPermissions();

  const siteId = selectedSiteId ?? '';
  const siteQuery = useSiteQuery(siteId, !!siteId);
  const roomsQuery = useRoomsQuery(siteId, undefined, !!siteId);
  const racksQuery = useRackListQuery();

  const site = siteQuery.data?.data;
  const rooms = useMemo(() => roomsQuery.data?.data ?? [], [roomsQuery.data]);

  const stats = useMemo(() => {
    const roomIds = new Set(rooms.map((room) => room.id));
    const racksByRoom = new Map<string, number>();
    let totalRacks = 0;
    let totalU = 0;

    for (const rack of racksQuery.data?.data ?? []) {
      const roomId = rack.current_location?.room_id;
      if (!roomId || !roomIds.has(roomId)) continue;
      totalRacks += 1;
      totalU += rack.u_capacity;
      racksByRoom.set(roomId, (racksByRoom.get(roomId) ?? 0) + 1);
    }

    return { totalRacks, totalU, racksByRoom };
  }, [rooms, racksQuery.data]);

  if (!selectedSiteId) return null;

  return (
    <div className="absolute inset-y-0 right-0 z-30 flex w-full max-w-md justify-end pointer-events-none">
      <div className="glass light:bg-muted/90 light:border-2 light:border-l-primary/50 relative h-full w-full max-w-md overflow-y-auto border-l border-cyan/20 p-6 pb-16 pointer-events-auto">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="label-mono light:text-primary light:font-bold text-[10px] text-cyan-ice uppercase tracking-wider">
                SITE PROFILE
              </div>
              {site ? (
                <>
                  <div className="title-display mt-1 text-lg text-foreground truncate">
                    {site.name}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="font-mono text-xs text-muted-foreground/60 light:text-muted-foreground/80 light:font-semibold">
                      SITE ID{': '}
                    </span>
                    <CopyableUserId value={site.id} />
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
              {canManageAssets && (
                <button
                  type="button"
                  onClick={() =>
                    setSiteModalState({
                      isOpen: true,
                      mode: 'edit',
                      siteId: selectedSiteId,
                    })
                  }
                  disabled={!site}
                  aria-label="Edit site"
                  title="Edit site"
                  className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-cyan disabled:opacity-40"
                >
                  <Pencil className="size-4" />
                </button>
              )}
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

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2">
            <Stat
              icon={<Layers className="size-3 text-cyan-ice" />}
              label="ROOMS"
              value={roomsQuery.isLoading ? '–' : rooms.length.toString()}
              themeConfig="light:bg-secondary"
            />
            <Stat
              icon={<Server className="size-3 text-emerald-400" />}
              label="RACKS"
              value={
                roomsQuery.isLoading || racksQuery.isLoading
                  ? '–'
                  : stats.totalRacks.toString()
              }
              themeConfig="light:bg-secondary"
            />
            <Stat
              icon={<Rows3 className="size-3 text-purple" />}
              label="TOTAL U"
              value={
                roomsQuery.isLoading || racksQuery.isLoading
                  ? '–'
                  : `${stats.totalU}U`
              }
              themeConfig="light:bg-secondary"
            />
          </div>

          {/* Rooms */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#25304A]/70 pb-1">
              <div className="flex items-center gap-1.5 font-bold text-xs text-muted-foreground">
                <Layers className="size-3 text-cyan-ice" />
                ROOMS ({rooms.length})
              </div>
              {canManageAssets && (
                <button
                  type="button"
                  onClick={() =>
                    setRoomModalState({
                      isOpen: true,
                      mode: 'create',
                      siteId: selectedSiteId,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 font-mono text-[10px] text-cyan-ice transition-colors hover:border-cyan/40 hover:bg-cyan/10"
                >
                  <Plus className="size-3" /> ADD ROOM
                </button>
              )}
            </div>

            {roomsQuery.isLoading ? (
              <div className="space-y-2" aria-busy="true">
                {[0, 1].map((i) => (
                  <div
                    key={i}
                    className="h-16 rounded-lg bg-white/5 light:bg-black/5 animate-pulse"
                  />
                ))}
              </div>
            ) : rooms.length === 0 ? (
              <div className="panel light:bg-secondary space-y-3 p-4 text-center">
                <p className="text-xs text-muted-foreground">
                  This site has no rooms yet. Rooms hold the floor grid where
                  racks are placed.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setRoomModalState({
                      isOpen: true,
                      mode: 'create',
                      siteId: selectedSiteId,
                    })
                  }
                  className="rounded-lg border border-cyan/30 px-3 py-1.5 font-mono text-xs text-cyan-ice transition-colors hover:bg-cyan/10"
                >
                  Create first room
                </button>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {rooms.map((room) => (
                  <li key={room.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedRoomId(room.id, selectedSiteId)}
                      className="panel light:bg-primary flex w-full items-center justify-between gap-3 p-3 text-left text-xs transition-colors duration-150 hover:border-cyan/40 hover:bg-cyan/5 hover:light:bg-primary/80"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-mono font-semibold text-foreground/90 light:text-background">
                          {room.name}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] tabular-nums text-muted-foreground/70 light:text-background/80">
                          {formatRoomSize(room.width_mm, room.depth_mm)} ·{' '}
                          {room.grid_snap_mm} mm grid
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span
                          className={`rounded-[3px] border px-1.5 py-0.5 text-[9px] font-bold ${ROOM_STATUS_COLOR[room.status]}`}
                        >
                          {room.status}
                        </span>
                        <span className="text-[10px] tabular-nums text-muted-foreground/70 light:text-background/80">
                          {stats.racksByRoom.get(room.id) ?? 0} rack(s)
                        </span>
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
