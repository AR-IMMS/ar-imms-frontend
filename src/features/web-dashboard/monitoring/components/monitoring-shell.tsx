'use client';

import { useEffect, type ReactNode } from 'react';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { GrafanaConfigProvider } from '../lib/grafana-config-context';
import MonitoringHierarchicalTree from './monitoring-hierarchical-tree';

interface MonitoringShellProps {
  grafanaBaseUrl: string;
  children: ReactNode;
}

/** Client shell wrapping monitoring routes with Grafana runtime config and the unified topology rail. */
export function MonitoringShell({
  grafanaBaseUrl,
  children,
}: MonitoringShellProps) {
  useEffect(() => {
    return () => {
      useAssetStore.getState().resetSelection();
    };
  }, []);

  return (
    <GrafanaConfigProvider grafanaBaseUrl={grafanaBaseUrl}>
      <div className="relative flex flex-1 min-h-0 w-full overflow-hidden bg-background">
        <MonitoringHierarchicalTree />
        <main className="relative flex flex-1 min-w-0 flex-col overflow-hidden">
          {children}
        </main>
      </div>
    </GrafanaConfigProvider>
  );
}
