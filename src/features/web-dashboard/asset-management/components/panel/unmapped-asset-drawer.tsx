'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  useAssetListQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import {
  useUnmapAssetMutation,
  useUnplaceRackMutation,
} from '@/hooks/asset/use-asset-mutations';
import { useAssetStore } from '../../hooks/useAssetStore';
import { resolveRoomEtag } from '../../hooks/useRoomMapWithEtag';
import { ASSET_PAGE_SIZE_MAX, type DrawerFilterTab } from '../../lib/constant';
import {
  handleRoomLayoutConflict,
  isNodeLifecyclePendingError,
} from '../../lib/utils/etag';
import { DrawerHeaderControls } from '../drawer/drawer-header-controls';
import { UnplacedAssetsLanes } from '../drawer/unplaced-assets-lanes';

export function UnmappedAssetsDrawer() {
  const [activeTab, setActiveTab] = useState<DrawerFilterTab>('all');
  const [showRetired, setShowRetired] = useState(false);

  const racksQuery = useRackListQuery();
  const assetsQuery = useAssetListQuery({
    page_size: ASSET_PAGE_SIZE_MAX,
  });

  const selectedRackId = useAssetStore((s) => s.selectedRackId);
  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);
  const isUnmappedDrawerOpen = useAssetStore((s) => s.isUnmappedDrawerOpen);
  const draggedAsset = useAssetStore((s) => s.draggedAsset);

  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setSelectedAssetId = useAssetStore((s) => s.setSelectedAssetId);
  const setSelectedNodeCode = useAssetStore((s) => s.setSelectedNodeCode);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );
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
  const setAssetModalState = useAssetStore((s) => s.setAssetModalState);

  const unplaceRackMutation = useUnplaceRackMutation();
  const unmapAssetMutation = useUnmapAssetMutation();

  const unplacedRacks = useMemo(
    () =>
      (racksQuery.data?.data ?? []).filter(
        (rack) => rack.current_location === null
      ),
    [racksQuery.data]
  );

  const { activeNodes, retiredNodes } = useMemo(() => {
    const items = (assetsQuery.data?.data ?? []).filter(
      (a) => a.current_placement === null
    );
    return {
      activeNodes: items.filter((a) => a.lifecycle_state !== 'RETIRED'),
      retiredNodes: items.filter((a) => a.lifecycle_state === 'RETIRED'),
    };
  }, [assetsQuery.data]);

  const visibleNodes = useMemo(
    () => (showRetired ? [...activeNodes, ...retiredNodes] : activeNodes),
    [showRetired, activeNodes, retiredNodes]
  );

  const totalBadgeCount = unplacedRacks.length + visibleNodes.length;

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
    if (!draggedAsset || draggedAsset.origin !== 'canvas') return;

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
              idempotencyKey: crypto.randomUUID(),
            });
            toast.success('Node unmapped and returned to drawer.');
          } catch (error) {
            if (isNodeLifecyclePendingError(error)) {
              toast.warning(
                'Unmap operation is pending in Fleet gate. Retry it from Pending Ops.'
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
        if (draggedAsset?.origin === 'canvas') {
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
        <button
          type="button"
          onClick={() => {
            const nextOpen = !isUnmappedDrawerOpen;
            setIsUnmappedDrawerOpen(nextOpen);
            if (nextOpen) {
              setSelectedRackId(null);
              setSelectedAssetId(null);
              setSelectedNodeCode(null);
              setActivePanelType(null);
            }
          }}
          className="flex items-center gap-2 font-semibold cursor-pointer hover:text-cyan transition-colors focus-visible:outline-2 focus-visible:outline-cyan"
        >
          <span>UNMAPPED ASSETS</span>
          <span className="bg-cyan/10 border border-cyan/30 text-cyan rounded-full px-2 py-0.5 text-[11px] tabular-nums">
            {totalBadgeCount}
          </span>
          {draggedAsset?.origin === 'canvas' && (
            <span className="text-[10px] text-amber animate-pulse font-bold ml-3">
              DROP HERE TO UNPLACE / UNMAP ASSET
            </span>
          )}
        </button>

        <DrawerHeaderControls
          isOpen={isUnmappedDrawerOpen}
          activeTab={activeTab}
          unplacedRacksCount={unplacedRacks.length}
          visibleNodesCount={visibleNodes.length}
          retiredNodesCount={retiredNodes.length}
          showRetired={showRetired}
          onChangeTab={setActiveTab}
          onToggleShowRetired={() => setShowRetired((prev) => !prev)}
          onOpenRegisterNode={() =>
            setAssetModalState({ isOpen: true, mode: 'create' })
          }
          onToggleOpen={() => setIsUnmappedDrawerOpen(!isUnmappedDrawerOpen)}
        />
      </div>

      {isUnmappedDrawerOpen && (
        <UnplacedAssetsLanes
          activeTab={activeTab}
          unplacedRacks={unplacedRacks}
          visibleNodes={visibleNodes}
          isRacksLoading={racksQuery.isLoading}
          isNodesLoading={assetsQuery.isLoading}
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
            setAssignNodeModalState({
              nodeId,
              rackId: '',
              isMove: false,
            })
          }
        />
      )}
    </div>
  );
}
