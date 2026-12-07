'use client';

import Header from '@/components/layout/web-dashboard/header';
import BulkMarkerExport from '@/features/web-dashboard/asset-management/bulk-marker-export';
import HierarchicalTreeSidebar from '@/features/web-dashboard/asset-management/components/hierachical-tree';
import { UnmappedAssetsDrawer } from '@/features/web-dashboard/asset-management/components/panel/unmapped-asset-drawer';
import { Clock, Cpu, Plus, QrCode, ScanLine } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useAssetPermissions } from '@/features/web-dashboard/asset-management/hooks/useAssetPermissions';
import { NODE_LIFECYCLE_OPS_LIMIT } from '@/features/web-dashboard/asset-management/lib/constant';
import { useNodeLifecycleOperationsQuery } from '@/hooks/asset/use-asset-queries';
import { useUiConfigStore } from '@/stores/ui-config-store';
import { motion } from 'framer-motion';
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
  const { isTopologyTreeCollapsed } = useUiConfigStore();
  const { canManageAssets } = useAssetPermissions();
  const [exportOpen, setExportOpen] = useState(false);

  const pendingOpsQuery = useNodeLifecycleOperationsQuery(
    NODE_LIFECYCLE_OPS_LIMIT,
    canManageAssets
  );
  const pendingCount = pendingOpsQuery.data?.data.items.length ?? 0;

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0 w-full overflow-hidden">
      <div className="pt-6 px-6">
        <Header
          eyebrow="ADMIN // TOPOLOGY VISUALIZER"
          title="Asset Management"
          actions={
            <>
              <button
                type="button"
                onClick={() => setQrLookupModalOpen(true)}
                disabled={exportOpen}
                className="glass rounded-lg px-3 py-2 text-xs label-mono text-cyan-ice border border-border hover:border-cyan/40 transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-cyan"
              >
                <ScanLine className="size-3.5" /> QR Lookup
              </button>
              {canManageAssets && (
                <>
                  <button
                    type="button"
                    onClick={() => setPendingLifecycleOpsOpen(true)}
                    className={`rounded-lg px-3 py-2 text-xs label-mono border transition-colors duration-150 inline-flex items-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan ${
                      pendingCount > 0
                        ? 'border-amber/50 bg-amber/10 text-amber hover:border-amber'
                        : 'glass border-border text-muted-foreground hover:border-cyan/40 hover:text-foreground'
                    }`}
                  >
                    <Clock className="size-3.5" />
                    <span>Pending Ops</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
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
                    className="glass rounded-lg px-3 py-2 text-xs label-mono text-cyan-ice border border-border hover:border-cyan/50 transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-cyan"
                  >
                    <QrCode className="size-3.5" /> Bulk Label Export
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAssetModalState({ isOpen: true, mode: 'create' })
                    }
                    disabled={exportOpen}
                    className="glass rounded-lg px-3 py-2 text-xs label-mono text-cyan-ice border border-cyan/30 hover:border-cyan/60 hover:bg-cyan/10 transition-colors duration-150 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-cyan"
                  >
                    <Cpu className="size-3.5" />
                    <span>Register New Node</span>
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
                    className="rounded-lg px-3 py-2 text-xs label-mono bg-gradient-to-r from-cyan to-electric text-primary-foreground light:text-destructive-foreground light:font-bold hover:brightness-110 transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-cyan"
                  >
                    <Plus className="size-3.5" /> Register New Rack
                  </button>
                </>
              )}
            </>
          }
        />
      </div>

      <div className="relative flex items-stretch flex-1 min-h-0 w-full overflow-hidden">
        <motion.aside
          initial={false}
          animate={{
            width: isTopologyTreeCollapsed ? 0 : '20%',
            minWidth: isTopologyTreeCollapsed ? 0 : 240,
            paddingLeft: 24,
          }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="relative pb-6 z-10 shrink-0 flex flex-col overflow-visible"
        >
          <HierarchicalTreeSidebar />
        </motion.aside>

        <main className="relative flex-1 min-w-0 overflow-hidden flex flex-col">
          <WorkspaceBreadcrumbs
            className={`!z-40 absolute top-0 ${isTopologyTreeCollapsed ? 'left-0' : 'left-4'} ${
              activePanelType
                ? 'max-w-[calc(100%-29rem)]'
                : 'max-w-[calc(100%-2rem)]'
            }`}
          />
          <div className="flex-1 min-h-0 h-full w-full flex flex-col">
            {children}
          </div>
        </main>

        <UnmappedAssetsDrawer />
      </div>

      {canManageAssets && exportOpen && (
        <BulkMarkerExport onClose={() => setExportOpen(false)} />
      )}
    </div>
  );
}
