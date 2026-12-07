'use client';

import { useMemo, useState } from 'react';
import {
  useInfiniteAssetListQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import { useAssetPermissions } from '../../hooks/useAssetPermissions';
import { useAssetStore } from '../../hooks/useAssetStore';
import { ASSET_PAGE_SIZE_MAX, type DrawerFilterTab } from '../../lib/constant';
import { DrawerHeaderControls } from '../drawer/drawer-header-controls';
import { UnplacedAssetsLanes } from '../drawer/unplaced-assets-lanes';

export function UnmappedAssetsDrawer() {
  const [activeTab, setActiveTab] = useState<DrawerFilterTab>('all');
  const [showRetired, setShowRetired] = useState(false);

  const { canManageAssets } = useAssetPermissions();
  const racksQuery = useRackListQuery();
  const assetsQuery = useInfiniteAssetListQuery({
    is_placed: false,
    page_size: ASSET_PAGE_SIZE_MAX,
  });

  const selectedRackId = useAssetStore((s) => s.selectedRackId);
  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);

  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setSelectedAssetId = useAssetStore((s) => s.setSelectedAssetId);
  const setSelectedNodeCode = useAssetStore((s) => s.setSelectedNodeCode);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);
  const setDraggedAsset = useAssetStore((s) => s.setDraggedAsset);
  const setDragOverGridCell = useAssetStore((s) => s.setDragOverGridCell);
  const setDragOverRackId = useAssetStore((s) => s.setDragOverRackId);
  const setRelocateRackModalState = useAssetStore(
    (s) => s.setRelocateRackModalState
  );
  const setAssignNodeModalState = useAssetStore(
    (s) => s.setAssignNodeModalState
  );
  const setAssetModalState = useAssetStore((s) => s.setAssetModalState);

  const unplacedRacks = useMemo(
    () =>
      (racksQuery.data?.data ?? []).filter(
        (rack) => rack.current_location === null
      ),
    [racksQuery.data]
  );

  const { activeNodes, retiredNodes } = useMemo(() => {
    const pages = assetsQuery.data?.pages ?? [];
    const items = pages
      .flatMap((page) => page.data)
      .filter((a) => a.current_placement === null);
    return {
      activeNodes: items.filter((a) => a.lifecycle_state !== 'RETIRED'),
      retiredNodes: items.filter((a) => a.lifecycle_state === 'RETIRED'),
    };
  }, [assetsQuery.data]);

  const visibleNodes = useMemo(
    () => (showRetired ? [...activeNodes, ...retiredNodes] : activeNodes),
    [showRetired, activeNodes, retiredNodes]
  );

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

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <DrawerHeaderControls
        isOpen={true}
        canManageAssets={canManageAssets}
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
        onToggleOpen={() => undefined}
      />

      <UnplacedAssetsLanes
        activeTab={activeTab}
        canManageAssets={canManageAssets}
        unplacedRacks={unplacedRacks}
        visibleNodes={visibleNodes}
        isRacksLoading={racksQuery.isLoading}
        isNodesLoading={assetsQuery.isLoading}
        hasMoreNodes={Boolean(assetsQuery.hasNextPage)}
        isFetchingMoreNodes={assetsQuery.isFetchingNextPage}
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
        onLoadMoreNodes={() => void assetsQuery.fetchNextPage()}
      />
    </div>
  );
}
