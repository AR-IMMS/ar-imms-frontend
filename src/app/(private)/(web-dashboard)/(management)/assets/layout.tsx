'use client';

import BulkMarkerExport from '@/features/web-dashboard/asset-management/bulk-marker-export';
import { AssetLeftRail } from '@/features/web-dashboard/asset-management/components/asset-left-rail';
import { Clock, Cpu, Plus, QrCode, ScanLine } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useAssetPermissions } from '@/features/web-dashboard/asset-management/hooks/useAssetPermissions';
import { NODE_LIFECYCLE_OPS_LIMIT } from '@/features/web-dashboard/asset-management/lib/constant';
import { useNodeLifecycleOperationsQuery } from '@/hooks/asset/use-asset-queries';
import { WorkspaceBreadcrumbs } from '@/components/common/workspace-breadcrumbs';

export default function AssetManagementLayout({
  children,
}: {
  children: ReactNode;
}) {
  const setCreateEditRackModal = useAssetStore((s) => s.setCreateEditRackModal);
  const setAssetModalState = useAssetStore((s) => s.setAssetModalState);
  const setPendingLifecycleOpsOpen = useAssetStore(
    (s) => s.setPendingLifecycleOpsOpen
  );
  const setQrLookupModalOpen = useAssetStore((s) => s.setQrLookupModalOpen);
  const selectedRoomId = useAssetStore((s) => s.selectedRoomId);
  const activePanelType = useAssetStore((s) => s.activePanelType);
  const isWalkwayEditMode = useAssetStore((s) => s.isWalkwayEditMode);
  const { canManageAssets } = useAssetPermissions();
  const [exportOpen, setExportOpen] = useState(false);

  // Clear asset selection only when leaving the Asset Management route
  useEffect(() => {
    return () => {
      useAssetStore.getState().resetSelection();
    };
  }, []);

  const pendingOpsQuery = useNodeLifecycleOperationsQuery(
    NODE_LIFECYCLE_OPS_LIMIT,
    canManageAssets
  );
  const pendingCount = pendingOpsQuery.data?.data.items.length ?? 0;

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      {/* Unified Blueprint Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3 shrink-0">
        <div className="flex min-w-0 items-center">
          <h1 className="shrink-0 text-base font-semibold tracking-tight text-foreground text-balance">
            Asset Management
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setQrLookupModalOpen(true)}
            disabled={exportOpen}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ScanLine className="size-3.5" aria-hidden="true" />
            <span>QR Lookup</span>
          </button>

          {canManageAssets && (
            <>
              <button
                type="button"
                onClick={() => setPendingLifecycleOpsOpen(true)}
                className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  pendingCount > 0
                    ? 'border-amber/40 bg-amber/10 text-amber hover:border-amber'
                    : 'border-border bg-surface-1 text-muted-foreground hover:border-primary/50 hover:bg-surface-2 hover:text-foreground'
                }`}
              >
                <Clock className="size-3.5" aria-hidden="true" />
                <span>Pending Ops</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-xs leading-none font-semibold tabular-nums ${
                    pendingCount > 0
                      ? 'bg-amber/20 text-amber'
                      : 'bg-surface-2 text-muted-foreground'
                  }`}
                >
                  {pendingCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setExportOpen(true)}
                disabled={exportOpen}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <QrCode className="size-3.5" aria-hidden="true" />
                <span>Bulk Label Export</span>
              </button>

              <span
                className="hidden h-5 w-px bg-border sm:inline-block"
                aria-hidden="true"
              />

              <button
                type="button"
                onClick={() =>
                  setAssetModalState({ isOpen: true, mode: 'create' })
                }
                disabled={exportOpen}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Cpu className="size-3.5 text-entity-node" aria-hidden="true" />
                <span>Register Node</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setCreateEditRackModal({
                    isOpen: true,
                    roomId: selectedRoomId,
                  })
                }
                disabled={exportOpen}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>Register Rack</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Docked 3-Column Workspace (No absolute overlays) */}
      <div className="relative flex flex-1 min-h-0 w-full overflow-hidden">
        <AssetLeftRail />

        <div className="relative flex flex-1 min-w-0 flex-col overflow-hidden">
          <WorkspaceBreadcrumbs
            className={`absolute left-4 z-20 shadow-sm ${
              isWalkwayEditMode ? 'top-14' : 'top-3'
            } ${
              activePanelType
                ? 'max-w-[calc(100%-2rem)] xl:max-w-[calc(100%-25.5rem)]'
                : 'max-w-[calc(100%-2rem)]'
            }`}
          />
          {children}
        </div>
      </div>

      {canManageAssets && exportOpen && (
        <BulkMarkerExport onClose={() => setExportOpen(false)} />
      )}
    </div>
  );
}
