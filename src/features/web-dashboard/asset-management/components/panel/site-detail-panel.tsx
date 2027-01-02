'use client';

import { useMemo } from 'react';
import {
  Building2,
  X,
  Server,
  Layers,
  Rows3,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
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
import { DetailSection } from './detail-section';

interface SiteDetailPanelProps {
  onClose: () => void;
}

export function SiteDetailPanel({ onClose }: SiteDetailPanelProps) {
  const selectedSiteId = useAssetStore((s) => s.selectedSiteId);
  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
  const setSiteModalState = useAssetStore((s) => s.setSiteModalState);
  const setRoomModalState = useAssetStore((s) => s.setRoomModalState);
  const setPurgeModalState = useAssetStore((s) => s.setPurgeModalState);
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
    <aside
      aria-label="Site details"
      className="absolute inset-y-0 right-0 z-30 flex h-full w-full max-w-[380px] flex-col overflow-hidden border-l border-border bg-background shadow-xl xl:static xl:z-auto xl:w-[380px] xl:shrink-0 xl:shadow-none"
    >
      {/* Sticky Entity Header */}
      <div className="shrink-0 space-y-3.5 border-b border-border bg-surface-1 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded border border-entity-site/30 bg-entity-site/10 px-1.5 py-0.5 font-mono text-xs font-semibold uppercase text-entity-site">
              <Building2 className="size-3" aria-hidden="true" />
              Site
            </span>
            {site ? (
              <>
                <h2 className="mt-1.5 truncate text-base font-semibold text-foreground text-balance">
                  {site.name}
                </h2>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">ID</span>
                  <CopyableUserId value={site.id} />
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
                setSiteModalState({
                  isOpen: true,
                  mode: 'edit',
                  siteId: selectedSiteId,
                })
              }
              disabled={!site}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setRoomModalState({
                  isOpen: true,
                  mode: 'create',
                  siteId: selectedSiteId,
                })
              }
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Add room</span>
            </button>
            <button
              type="button"
              aria-label="Delete site"
              title="Delete site permanently"
              disabled={!site}
              onClick={() =>
                site &&
                setPurgeModalState({
                  entityType: 'site',
                  entityId: site.id,
                  displayName: site.name,
                })
              }
              className="ml-auto inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-critical/35 bg-critical/10 px-2.5 text-xs font-medium text-critical transition-colors hover:bg-critical/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Recessed Body */}
      <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          <Stat
            icon={<Layers className="size-3.5 text-entity-room" />}
            label="Rooms"
            value={roomsQuery.isLoading ? '–' : rooms.length.toString()}
          />
          <Stat
            icon={<Server className="size-3.5 text-entity-rack" />}
            label="Racks"
            value={
              roomsQuery.isLoading || racksQuery.isLoading
                ? '–'
                : stats.totalRacks.toString()
            }
          />
          <Stat
            icon={<Rows3 className="size-3.5 text-entity-node" />}
            label="Total U"
            value={
              roomsQuery.isLoading || racksQuery.isLoading
                ? '–'
                : `${stats.totalU}U`
            }
          />
        </div>

        {/* Rooms CAD Section */}
        <DetailSection
          title="Rooms"
          icon={<Layers className="size-3.5 text-entity-room" />}
          count={rooms.length}
        >
          {roomsQuery.isLoading ? (
            <div className="space-y-2 p-3.5" aria-busy="true">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-md bg-surface-2"
                />
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <div className="space-y-3 p-4 text-center">
              <p className="text-xs text-muted-foreground">
                This site has no rooms yet. Rooms hold the floor grid where
                racks are placed.
              </p>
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
                  className="h-8 cursor-pointer rounded-md border border-primary/40 bg-primary/10 px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Create first room
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {rooms.map((room) => (
                <li key={room.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedRoomId(room.id, selectedSiteId)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-foreground">
                        {room.name}
                      </div>
                      <div className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                        {formatRoomSize(room.width_mm, room.depth_mm)} ·{' '}
                        {room.grid_snap_mm} mm
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-xs font-medium ${ROOM_STATUS_COLOR[room.status]}`}
                      >
                        {room.status}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {stats.racksByRoom.get(room.id) ?? 0} racks
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </DetailSection>
      </div>
    </aside>
  );
}
