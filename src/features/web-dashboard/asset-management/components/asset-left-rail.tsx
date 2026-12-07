'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { toast } from 'sonner';
import {
  useUnmapAssetMutation,
  useUnplaceRackMutation,
} from '@/hooks/asset/use-asset-mutations';
import {
  useInfiniteAssetListQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { useUiConfigStore } from '@/stores/ui-config-store';
import { useAssetPermissions } from '../hooks/useAssetPermissions';
import { useAssetStore } from '../hooks/useAssetStore';
import { resolveRoomEtag } from '../hooks/useRoomMapWithEtag';
import { ASSET_PAGE_SIZE_MAX } from '../lib/constant';
import {
  handleRoomLayoutConflict,
  isNodeLifecyclePendingError,
} from '../lib/utils/etag';
import HierarchicalTreeSidebar from './hierachical-tree';
import { UnmappedAssetsDrawer } from './panel/unmapped-asset-drawer';

export function AssetLeftRail() {
  const { isTopologyTreeCollapsed, toggleTopologyTree } = useUiConfigStore();
  const { canManageAssets } = useAssetPermissions();

  const isUnmappedDrawerOpen = useAssetStore((s) => s.isUnmappedDrawerOpen);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );
  const draggedAsset = useAssetStore((s) => s.draggedAsset);
  const setDraggedAsset = useAssetStore((s) => s.setDraggedAsset);
  const setConfirmMoveModalState = useAssetStore(
    (s) => s.setConfirmMoveModalState
  );

  const racksQuery = useRackListQuery();
  const assetsQuery = useInfiniteAssetListQuery({
    is_placed: false,
    page_size: ASSET_PAGE_SIZE_MAX,
  });

  const unplaceRackMutation = useUnplaceRackMutation();
  const unmapAssetMutation = useUnmapAssetMutation();
  const [isDragOverRail, setIsDragOverRail] = useState(false);

  useEffect(() => {
    const clearDragOver = () => setIsDragOverRail(false);
    window.addEventListener('dragend', clearDragOver);
    return () => window.removeEventListener('dragend', clearDragOver);
  }, []);

  const unplacedCount = useMemo(() => {
    const rackCount = (racksQuery.data?.data ?? []).filter(
      (rack) => rack.current_location === null
    ).length;
    const nodeCount = (assetsQuery.data?.pages ?? [])
      .flatMap((page) => page.data)
      .filter(
        (asset) =>
          asset.current_placement === null &&
          asset.lifecycle_state !== 'RETIRED'
      ).length;
    return rackCount + nodeCount;
  }, [racksQuery.data, assetsQuery.data]);

  const canDropCanvasAsset =
    canManageAssets && draggedAsset?.origin === 'canvas';

  const handleDropOnRail = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverRail(false);
    if (!canManageAssets || !draggedAsset || draggedAsset.origin !== 'canvas') {
      return;
    }

    const assetId = draggedAsset.id;
    const assetType = draggedAsset.type;

    if (assetType === 'rack') {
      const sourceRoomId = draggedAsset.sourceRoomId ?? null;
      setConfirmMoveModalState({
        assetType: 'rack',
        assetId,
        targetCoords: {
          siteCode: null,
          roomCode: null,
          rowCode: null,
          positionCode: null,
          isUnplace: true,
        },
        onConfirm: async () => {
          try {
            const etag = sourceRoomId
              ? await resolveRoomEtag(sourceRoomId)
              : undefined;
            await unplaceRackMutation.mutateAsync({
              rackId: assetId,
              etag,
              roomId: sourceRoomId ?? undefined,
            });
            toast.success('Rack unplaced and moved to Unmapped.');
          } catch (error) {
            handleRoomLayoutConflict(error, [sourceRoomId]);
          }
        },
      });
    } else {
      const idempotencyKey = crypto.randomUUID();
      setConfirmMoveModalState({
        assetType: 'node',
        assetId,
        targetCoords: {
          siteCode: null,
          roomCode: null,
          rowCode: null,
          positionCode: null,
          rackId: null,
          isUnmap: true,
        },
        onConfirm: async () => {
          try {
            await unmapAssetMutation.mutateAsync({
              assetId,
              idempotencyKey,
            });
            toast.success('Node unmapped and moved to Unmapped.');
          } catch (error) {
            if (isNodeLifecyclePendingError(error)) {
              const opSuffix =
                isApiError(error) && error.operationId
                  ? ` (Operation ID: ${error.operationId})`
                  : '';
              toast.warning(
                `Unmap operation is pending in Fleet gate${opSuffix}. Retry it from Pending Ops.`
              );
            }
          }
        },
      });
    }

    setDraggedAsset(null);
  };

  if (isTopologyTreeCollapsed) {
    return (
      <aside
        aria-label="Collapsed topology rail"
        onDragOver={(e) => {
          if (canDropCanvasAsset) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            setIsDragOverRail(true);
          }
        }}
        onDragLeave={() => setIsDragOverRail(false)}
        onDrop={handleDropOnRail}
        className={`flex w-10 shrink-0 flex-col items-center gap-2 border-r border-border bg-surface-1 py-3 transition-colors ${
          isDragOverRail ? 'bg-amber/10 border-amber/50' : ''
        }`}
      >
        <button
          type="button"
          onClick={toggleTopologyTree}
          aria-label="Expand topology rail"
          title="Expand topology rail"
          className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-surface-2 text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>

        {unplacedCount > 0 && (
          <button
            type="button"
            onClick={() => {
              toggleTopologyTree();
              setIsUnmappedDrawerOpen(true);
            }}
            aria-label={`Open unmapped assets (${unplacedCount})`}
            title={`Unmapped assets (${unplacedCount})`}
            className="mt-1 inline-flex size-8 items-center justify-center rounded-md border border-border bg-surface-2 text-xs font-mono font-semibold tabular-nums text-primary transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {unplacedCount > 99 ? '99+' : unplacedCount}
          </button>
        )}
      </aside>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-label="Collapse topology rail"
        tabIndex={-1}
        onClick={toggleTopologyTree}
        className="fixed inset-x-0 top-14 bottom-0 z-20 bg-black/45 light:bg-slate-900/25 md:hidden"
      />
      <aside
        aria-label="Topology and unmapped assets"
        onDragOver={(e) => {
          if (canDropCanvasAsset) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            setIsDragOverRail(true);
          }
        }}
        onDragLeave={() => setIsDragOverRail(false)}
        onDrop={handleDropOnRail}
        className={`fixed top-14 bottom-0 left-0 z-30 flex w-72 max-w-[85vw] shrink-0 flex-col border-r border-border bg-surface-1 shadow-xl transition-colors md:static md:inset-auto md:z-auto md:shadow-none ${
          isDragOverRail ? 'ring-2 ring-inset ring-amber bg-amber/5' : ''
        }`}
      >
        {/* 2-Tab Segmented Switcher + Collapse Toggle */}
        <div className="flex shrink-0 items-center gap-2 border-b border-border p-2.5">
          <div
            role="tablist"
            aria-label="Asset navigation mode"
            className="grid flex-1 grid-cols-2 gap-1 rounded-md border border-border bg-surface-2 p-0.5"
          >
            <button
              id="asset-rail-tab-topology"
              type="button"
              role="tab"
              aria-selected={!isUnmappedDrawerOpen}
              aria-controls="asset-rail-panel-topology"
              onClick={() => setIsUnmappedDrawerOpen(false)}
              className={`rounded px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer ${
                !isUnmappedDrawerOpen
                  ? 'bg-surface-1 text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Topology
            </button>
            <button
              id="asset-rail-tab-unmapped"
              type="button"
              role="tab"
              aria-selected={isUnmappedDrawerOpen}
              aria-controls="asset-rail-panel-unmapped"
              onClick={() => setIsUnmappedDrawerOpen(true)}
              className={`inline-flex items-center justify-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer ${
                isUnmappedDrawerOpen
                  ? 'bg-surface-1 text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Unmapped</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-xs leading-none font-semibold tabular-nums ${
                  isUnmappedDrawerOpen
                    ? 'bg-primary/15 text-primary'
                    : 'bg-surface-1 text-muted-foreground'
                }`}
              >
                {unplacedCount}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={toggleTopologyTree}
            aria-label="Collapse topology rail"
            title="Collapse topology rail"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Active Tab Content — keep HierarchicalTreeSidebar mounted so tree state and selection persist */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            id="asset-rail-panel-topology"
            role="tabpanel"
            aria-labelledby="asset-rail-tab-topology"
            hidden={isUnmappedDrawerOpen}
            className={
              isUnmappedDrawerOpen
                ? 'hidden'
                : 'flex min-h-0 flex-1 flex-col overflow-hidden'
            }
          >
            <HierarchicalTreeSidebar />
          </div>
          {isUnmappedDrawerOpen && (
            <div
              id="asset-rail-panel-unmapped"
              role="tabpanel"
              aria-labelledby="asset-rail-tab-unmapped"
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <UnmappedAssetsDrawer />
            </div>
          )}
        </div>

        {/* Drag-to-unplace dropzone hint when dragging from Canvas */}
        {canDropCanvasAsset && (
          <div className="m-2.5 flex items-center justify-center gap-2 rounded-md border border-dashed border-amber bg-amber/10 px-3 py-2.5 text-xs font-medium text-amber">
            <Inbox className="size-4 shrink-0" aria-hidden="true" />
            <span>Drop here to unplace to Unmapped</span>
          </div>
        )}
      </aside>
    </>
  );
}
