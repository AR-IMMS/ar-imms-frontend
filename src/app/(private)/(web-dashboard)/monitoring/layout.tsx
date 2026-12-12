'use client';

import { useEffect, type ReactNode } from 'react';
import MonitoringHierarchicalTree from '@/features/web-dashboard/monitoring/components/monitoring-hierarchical-tree';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';

export default function MonitoringDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  useEffect(() => {
    return () => {
      useAssetStore.getState().resetSelection();
    };
  }, []);

  return (
    <div className="relative flex flex-1 min-h-0 w-full overflow-hidden bg-background">
      <MonitoringHierarchicalTree />
      <main className="relative flex flex-1 min-w-0 flex-col overflow-hidden">
        {children}
      </main>
    </div>
  );
}
