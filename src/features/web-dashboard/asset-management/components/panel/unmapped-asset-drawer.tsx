'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  useInfiniteAssetListQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import {
  useUnmapAssetMutation,
  useUnplaceRackMutation,
} from '@/hooks/asset/use-asset-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { Room } from '@/types/asset-topology';
import { useAssetPermissions } from '../../hooks/useAssetPermissions';
import { useAssetStore } from '../../hooks/useAssetStore';
import { resolveRoomEtag } from '../../hooks/useRoomMapWithEtag';
import {
  ASSET_PAGE_SIZE_MAX,
  type DrawerFilterTab,
  type DrawerSectionTab,
  type RetiredDrawerFilterTab,
} from '../../lib/constant';
import {
  handleRoomLayoutConflict,
  isNodeLifecyclePendingError,
} from '../../lib/utils/etag';
import { DrawerHeaderControls } from '../drawer/drawer-header-controls';
import { DrawerSectionTabs } from '../drawer/drawer-section-tabs';
import { RetiredAssetsLanes } from '../drawer/retired-assets-lanes';
import { UnplacedAssetsLanes } from '../drawer/unplaced-assets-lanes';

export function UnmappedAssetsDrawer() {
  const [unmappedFilter, setUnmappedFilter] = useState<DrawerFilterTab>('all');
  const [retiredFilter, setRetiredFilter] =
    useState<RetiredDrawerFilterTab>('all');

  const { canManageAssets } = useAssetPermissions();
  const racksQuery = useRackListQuery();
  const unplacedAssetsQuery = useInfiniteAssetListQuery({
    is_placed: false,
    page_size: ASSET_PAGE_SIZE_MAX,
  });
  const retiredAssetsQuery = useInfiniteAssetListQuery({
    lifecycle_state: 'RETIRED',
    page_size: ASSET_PAGE_SIZE_MAX,
  });

  const selectedRoomId = useAssetStore((s) => s.selectedRoomId);
  const selectedRackId = useAssetStore((s) => s.selectedRackId);
  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);
  const isUnmappedDrawerOpen = useAssetStore((s) => s.isUnmappedDrawerOpen);
  const activeDrawerSection = useAssetStore((s) => s.activeDrawerSection);
  const draggedAsset = useAssetStore((s) => s.draggedAsset);

  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setSelectedAssetId = useAssetStore((s) => s.setSelectedAssetId);
  const setSelectedNodeCode = useAssetStore((s) => s.setSelectedNodeCode);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );
  const setActiveDrawerSection = useAssetStore((s) => s.setActiveDrawerSection);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);
  const setDraggedAsset = useAssetStore((s) => s.setDraggedAsset);
  const setDragOverGridCell = useAssetStore((s) => s.setDragOverGridCell);
  const setDragOverRackId = useAssetStore((s) => s.setDragOverRackId);
  const setConfirmMoveModalState = useAssetStore(
    (s) => s.setConfirmMoveModalState
  );
  const setRelocateRackModalState = useAssetStore(
    (s) => s.setRelocateRackModalState
  );
  const setAssignNodeModalState = useAssetStore(
    (s) => s.setAssignNodeModalState
  );

  const unplaceRackMutation = useUnplaceRackMutation();
  const unmapAssetMutation = useUnmapAssetMutation();

  const unplacedRacks = useMemo(
    () =>
      (racksQuery.data?.data ?? []).filter(
        (rack) => rack.current_location === null
      ),
    [racksQuery.data]
  );

  const activeUnplacedNodes = useMemo(
    () =>
      (unplacedAssetsQuery.data?.pages ?? [])
        .flatMap((page) => page.data)
        .filter(
          (a) => a.current_placement === null && a.lifecycle_state !== 'RETIRED'
        ),
    [unplacedAssetsQuery.data]
  );

  const retiredNodes = useMemo(
    () => (retiredAssetsQuery.data?.pages ?? []).flatMap((page) => page.data),
    [retiredAssetsQuery.data]
  );

  const retiredRooms: Room[] = [];
  const unmappedTotalCount = unplacedRacks.length + activeUnplacedNodes.length;
  const retiredTotalCount = retiredRooms.length + retiredNodes.length;

  const handleSelectSection = (section: DrawerSectionTab) => {
    if (!isUnmappedDrawerOpen) {
      setActiveDrawerSection(section);
      setIsUnmappedDrawerOpen(true);
      setSelectedRackId(null);
      setSelectedAssetId(null);
      setSelectedNodeCode(null);
      setActivePanelType(null);
      return;
    }
    if (activeDrawerSection === section) {
      setIsUnmappedDrawerOpen(false);
      return;
    }
    setActiveDrawerSection(section);
  };

  const handleDragStart = (
    e: React.DragEvent,
    type: 'rack' | 'node',
    id: string
  ) => {
    setDraggedAsset({ type, id, origin: 'drawer' });
    e.dataTransfer.setData(
      'application/react-dnd',
      JSON.stringify({ type, id })
    );
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedAsset(null);
    setDragOverGridCell(null);
    setDragOverRackId(null);
  };

  const handleDropOnDrawer = (e: React.DragEvent) => {
    e.preventDefault();
    if (!canManageAssets || !draggedAsset || draggedAsset.origin !== 'canvas')
      return;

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
            toast.success('Rack unplaced and returned to drawer.');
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
            await unmapAssetMutation.mutateAsync({ assetId, idempotencyKey });
            toast.success('Node unmapped and returned to drawer.');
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

  return (
    <div
      onDragOver={(e) => {
        if (canManageAssets && draggedAsset?.origin === 'canvas') {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
        }
      }}
      onDrop={handleDropOnDrawer}
      className={`absolute bottom-0 left-0 right-0 z-40 bg-[#090f1d]/95 border-t border-cyan/20 backdrop-blur-xl transition-all duration-300 ${
        isUnmappedDrawerOpen ? 'h-64' : 'h-12'
      } ${draggedAsset?.origin === 'canvas' ? 'border-amber/60 bg-amber/10' : ''}`}
    >
      <div className="w-full flex items-center justify-between gap-4 px-6 h-11 border-b border-border/30 light:border-2 light:border-t-primary/50 font-mono text-xs text-foreground light:bg-accent">
        <DrawerSectionTabs
          isOpen={isUnmappedDrawerOpen}
          activeSection={activeDrawerSection}
          unmappedTotalCount={unmappedTotalCount}
          retiredTotalCount={retiredTotalCount}
          isCanvasDragging={draggedAsset?.origin === 'canvas'}
          onSelectSection={handleSelectSection}
        />

        <DrawerHeaderControls
          isOpen={isUnmappedDrawerOpen}
          activeSection={activeDrawerSection}
          unmappedFilter={unmappedFilter}
          retiredFilter={retiredFilter}
          unplacedRacksCount={unplacedRacks.length}
          unplacedNodesCount={activeUnplacedNodes.length}
          retiredRoomsCount={retiredRooms.length}
          retiredNodesCount={retiredNodes.length}
          onChangeUnmappedFilter={setUnmappedFilter}
          onChangeRetiredFilter={setRetiredFilter}
          onToggleOpen={() => setIsUnmappedDrawerOpen(!isUnmappedDrawerOpen)}
        />
      </div>

      {isUnmappedDrawerOpen && activeDrawerSection === 'unmapped' && (
        <UnplacedAssetsLanes
          activeTab={unmappedFilter}
          canManageAssets={canManageAssets}
          unplacedRacks={unplacedRacks}
          visibleNodes={activeUnplacedNodes}
          isRacksLoading={racksQuery.isLoading}
          isNodesLoading={unplacedAssetsQuery.isLoading}
          hasMoreNodes={Boolean(unplacedAssetsQuery.hasNextPage)}
          isFetchingMoreNodes={unplacedAssetsQuery.isFetchingNextPage}
          selectedRackId={selectedRackId}
          selectedNodeId={selectedAssetId ?? selectedNodeCode}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onSelectRack={(rackId) => {
            setSelectedRackId(rackId);
            setSelectedAssetId(null);
            setSelectedNodeCode(null);
            setActivePanelType('rack');
          }}
          onRelocateRack={(rackId) =>
            setRelocateRackModalState({ isOpen: true, rackId })
          }
          onSelectNode={(nodeId) => {
            setSelectedRackId(null);
            setSelectedAssetId(nodeId);
            setSelectedNodeCode(nodeId);
            setActivePanelType('node');
          }}
          onPlaceNode={(nodeId) =>
            setAssignNodeModalState({ nodeId, rackId: '', isMove: false })
          }
          onLoadMoreNodes={() => void unplacedAssetsQuery.fetchNextPage()}
        />
      )}

      {isUnmappedDrawerOpen && activeDrawerSection === 'retired' && (
        <RetiredAssetsLanes
          activeFilter={retiredFilter}
          retiredRooms={retiredRooms}
          retiredNodes={retiredNodes}
          isNodesLoading={retiredAssetsQuery.isLoading}
          hasMoreNodes={Boolean(retiredAssetsQuery.hasNextPage)}
          isFetchingMoreNodes={retiredAssetsQuery.isFetchingNextPage}
          selectedRoomId={selectedRoomId}
          selectedNodeId={selectedAssetId ?? selectedNodeCode}
          onSelectRetiredRoom={(room) => {
            setSelectedRoomId(room.id, room.site_id);
            setActivePanelType('room');
            setIsUnmappedDrawerOpen(false);
          }}
          onSelectNode={(nodeId) => {
            setSelectedRackId(null);
            setSelectedAssetId(nodeId);
            setSelectedNodeCode(nodeId);
            setActivePanelType('node');
          }}
          onLoadMoreNodes={() => void retiredAssetsQuery.fetchNextPage()}
        />
      )}
    </div>
  );
}
