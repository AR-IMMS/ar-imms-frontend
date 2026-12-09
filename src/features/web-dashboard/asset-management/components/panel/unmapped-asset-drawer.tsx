'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  useInfiniteAssetListQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import {
  useAllRetiredRoomsQuery,
  useDefaultDataCenterQuery,
  useSitesQuery,
  type RetiredRoomWithSite,
} from '@/hooks/asset/use-asset-topology-queries';
import { useActivePendingOps } from '../../hooks/useActivePendingOps';
import { useAssetPermissions } from '../../hooks/useAssetPermissions';
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  ASSET_PAGE_SIZE_MAX,
  type DrawerFilterTab,
  type RetiredDrawerFilterTab,
} from '../../lib/constant';
import { DrawerHeaderControls } from '../drawer/drawer-header-controls';
import { RetiredAssetsLanes } from '../drawer/retired-assets-lanes';
import { UnplacedAssetsLanes } from '../drawer/unplaced-assets-lanes';

export function UnmappedAssetsDrawer() {
  const [activeTab, setActiveTab] = useState<DrawerFilterTab>('all');
  const [retiredFilter, setRetiredFilter] =
    useState<RetiredDrawerFilterTab>('all');

  const { canManageAssets } = useAssetPermissions();
  const { pendingNodeIds } = useActivePendingOps(canManageAssets);
  const activeDrawerSection = useAssetStore((s) => s.activeDrawerSection);
  const setActiveDrawerSection = useAssetStore((s) => s.setActiveDrawerSection);
  const showRetired = activeDrawerSection === 'retired';

  const racksQuery = useRackListQuery();
  const retiredRacksQuery = useRackListQuery(
    { status: 'RETIRED' },
    showRetired
  );
  const unplacedAssetsQuery = useInfiniteAssetListQuery({
    is_placed: false,
    page_size: ASSET_PAGE_SIZE_MAX,
  });
  const retiredAssetsQuery = useInfiniteAssetListQuery(
    { lifecycle_state: 'RETIRED', page_size: ASSET_PAGE_SIZE_MAX },
    showRetired
  );
  const dcQuery = useDefaultDataCenterQuery(showRetired);
  const sitesQuery = useSitesQuery(
    dcQuery.data?.data.id ?? '',
    undefined,
    showRetired && Boolean(dcQuery.data?.data.id)
  );
  const { rooms: retiredRooms, isLoading: isRoomsLoading } =
    useAllRetiredRoomsQuery(sitesQuery.data?.data ?? [], showRetired);

  const selectedRoomId = useAssetStore((s) => s.selectedRoomId);
  const selectedRackId = useAssetStore((s) => s.selectedRackId);
  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);

  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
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
  const setRelocateRackModalState = useAssetStore(
    (s) => s.setRelocateRackModalState
  );
  const setAssignNodeModalState = useAssetStore(
    (s) => s.setAssignNodeModalState
  );
  const setPendingLifecycleOpsOpen = useAssetStore(
    (s) => s.setPendingLifecycleOpsOpen
  );

  const unplacedRacks = useMemo(
    () =>
      (racksQuery.data?.data ?? []).filter(
        (rack) => rack.status !== 'RETIRED' && rack.current_location === null
      ),
    [racksQuery.data]
  );

  const retiredRacks = retiredRacksQuery.data?.data ?? [];

  const activeNodes = useMemo(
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

  const handleDragStartRoom = (
    e: React.DragEvent,
    room: RetiredRoomWithSite
  ) => {
    setDraggedAsset({
      type: 'room',
      id: room.id,
      origin: 'drawer',
      isRetired: true,
      sourceSiteId: room.site_id,
      roomName: room.name,
    });
    e.dataTransfer.setData(
      'application/react-dnd',
      JSON.stringify({ type: 'room', id: room.id })
    );
    e.dataTransfer.effectAllowed = 'move';
  };

  const showPendingNodeToast = () => {
    toast.warning(
      'This node has a pending Fleet gate operation. Resolve it in Pending Ops first.',
      {
        action: {
          label: 'Open Pending Ops',
          onClick: () => setPendingLifecycleOpsOpen(true),
        },
      }
    );
  };

  const handleDragStart = (
    e: React.DragEvent,
    type: 'rack' | 'node',
    id: string,
    isRetired?: boolean
  ) => {
    if (type === 'node' && pendingNodeIds.has(id)) {
      e.preventDefault();
      showPendingNodeToast();
      return;
    }
    setDraggedAsset({ type, id, origin: 'drawer', isRetired });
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
        activeTab={activeTab}
        retiredFilter={retiredFilter}
        showRetired={showRetired}
        unplacedRacksCount={unplacedRacks.length}
        unplacedNodesCount={activeNodes.length}
        retiredRoomsCount={retiredRooms.length}
        retiredRacksCount={retiredRacks.length}
        retiredNodesCount={retiredNodes.length}
        onChangeTab={setActiveTab}
        onChangeRetiredFilter={setRetiredFilter}
        onToggleShowRetired={() =>
          setActiveDrawerSection(showRetired ? 'unmapped' : 'retired')
        }
      />

      {showRetired ? (
        <RetiredAssetsLanes
          activeFilter={retiredFilter}
          canManageAssets={canManageAssets}
          retiredRooms={retiredRooms}
          retiredRacks={retiredRacks}
          retiredNodes={retiredNodes}
          isRoomsLoading={
            dcQuery.isLoading || sitesQuery.isLoading || isRoomsLoading
          }
          isRacksLoading={retiredRacksQuery.isLoading}
          isNodesLoading={retiredAssetsQuery.isLoading}
          hasMoreNodes={Boolean(retiredAssetsQuery.hasNextPage)}
          isFetchingMoreNodes={retiredAssetsQuery.isFetchingNextPage}
          selectedRoomId={selectedRoomId}
          selectedRackId={selectedRackId}
          selectedNodeId={selectedAssetId ?? selectedNodeCode}
          pendingNodeIds={pendingNodeIds}
          onDragStartRoom={handleDragStartRoom}
          onDragStartRack={(e, id) => handleDragStart(e, 'rack', id, true)}
          onDragStartNode={(e, id) => handleDragStart(e, 'node', id, true)}
          onDragEnd={handleDragEnd}
          onSelectRetiredRoom={(room) => {
            setSelectedRoomId(room.id, room.site_id);
            setActivePanelType('room');
            // setIsUnmappedDrawerOpen(false);
          }}
          onSelectRack={(rackId) => {
            setSelectedRackId(rackId);
            setSelectedAssetId(null);
            setSelectedNodeCode(null);
            setActivePanelType('rack');
          }}
          onSelectNode={(nodeId) => {
            setSelectedRackId(null);
            setSelectedAssetId(nodeId);
            setSelectedNodeCode(nodeId);
            setActivePanelType('node');
          }}
          onLoadMoreNodes={() => void retiredAssetsQuery.fetchNextPage()}
        />
      ) : (
        <UnplacedAssetsLanes
          activeTab={activeTab}
          canManageAssets={canManageAssets}
          unplacedRacks={unplacedRacks}
          visibleNodes={activeNodes}
          isRacksLoading={racksQuery.isLoading}
          isNodesLoading={unplacedAssetsQuery.isLoading}
          hasMoreNodes={Boolean(unplacedAssetsQuery.hasNextPage)}
          isFetchingMoreNodes={unplacedAssetsQuery.isFetchingNextPage}
          selectedRackId={selectedRackId}
          selectedNodeId={selectedAssetId ?? selectedNodeCode}
          pendingNodeIds={pendingNodeIds}
          onDragStart={(e, type, id) => handleDragStart(e, type, id, false)}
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
          onPlaceNode={(nodeId) => {
            if (pendingNodeIds.has(nodeId)) {
              showPendingNodeToast();
              return;
            }
            setAssignNodeModalState({ nodeId, rackId: '', isMove: false });
          }}
          onLoadMoreNodes={() => void unplacedAssetsQuery.fetchNextPage()}
        />
      )}
    </div>
  );
}
