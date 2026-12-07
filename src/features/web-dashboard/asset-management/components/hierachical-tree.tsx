'use client';

import CommonHierarchicalTree from '@/components/common/hierarchical-tree';
import { useAssetPermissions } from '../hooks/useAssetPermissions';

export default function HierarchicalTreeSidebar() {
  const { canManageAssets } = useAssetPermissions();

  return (
    <CommonHierarchicalTree
      maxLevel="rack"
      searchPlaceholder="Search sites, rooms, racks..."
      enableTopologyActions={canManageAssets}
    />
  );
}
