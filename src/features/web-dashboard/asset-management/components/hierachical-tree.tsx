'use client';

import CommonHierarchicalTree from '@/components/common/hierarchical-tree';
import { useAssetPermissions } from '../hooks/useAssetPermissions';

export default function HierarchicalTreeSidebar() {
  const { canManageAssets } = useAssetPermissions();

  return (
    <CommonHierarchicalTree
      maxLevel="rack"
      selectionMode="topology"
      nodeSearchScope="all"
      includeArchivedInSearch
      searchPlaceholder="Search sites, rooms, racks, nodes…"
      enableTopologyActions={canManageAssets}
      hideCollapseButton
      resetOnUnmount={false}
      containerClassName="relative flex h-full min-h-0 flex-1 flex-col select-none"
      panelClassName="border-0 rounded-none bg-transparent p-3"
    />
  );
}
