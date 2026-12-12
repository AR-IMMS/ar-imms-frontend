'use client';

import { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useParams } from 'next/navigation';
import CommonHierarchicalTree from '@/components/common/hierarchical-tree';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useRackQuery } from '@/hooks/asset/use-asset-queries';
import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';
import { useUiConfigStore } from '@/stores/ui-config-store';

export default function MonitoringHierarchicalTree() {
  const { isTopologyTreeCollapsed, toggleTopologyTree } = useUiConfigStore();
  const params = useParams<{ rackId?: string; nodeId?: string }>();
  const paramRackId =
    typeof params?.rackId === 'string' ? params.rackId : undefined;
  const paramNodeId =
    typeof params?.nodeId === 'string' ? params.nodeId : undefined;

  const rackQuery = useRackQuery(paramRackId ?? '', Boolean(paramRackId));
  const rackRoomId = rackQuery.data?.data.current_location?.room_id ?? '';
  const roomQuery = useRoomQuery(rackRoomId, Boolean(rackRoomId));
  const roomSiteId = roomQuery.data?.data.site_id ?? '';

  useEffect(() => {
    if (!paramRackId && !paramNodeId) {
      useAssetStore.setState({
        selectedRackId: null,
        selectedAssetId: null,
        selectedNodeCode: null,
      });
      return;
    }

    if (paramRackId) {
      useAssetStore.setState({
        selectedRackId: paramRackId,
        selectedAssetId: paramNodeId ?? null,
        selectedNodeCode: paramNodeId ?? null,
        ...(rackRoomId ? { selectedRoomId: rackRoomId } : {}),
        ...(roomSiteId ? { selectedSiteId: roomSiteId } : {}),
      });
    }
  }, [paramRackId, paramNodeId, rackRoomId, roomSiteId]);

  if (isTopologyTreeCollapsed) {
    return (
      <aside
        aria-label="Collapsed topology rail"
        className="flex w-10 shrink-0 flex-col items-center gap-2 border-r border-border bg-surface-1 py-3"
      >
        <button
          type="button"
          onClick={toggleTopologyTree}
          aria-label="Expand topology rail"
          title="Expand topology rail"
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-2 text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </aside>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-label="Collapse topology rail"
        tabIndex={-1}
        onClick={toggleTopologyTree}
        className="fixed inset-x-0 top-14 bottom-0 z-20 bg-black/45 light:bg-slate-900/25 md:hidden"
      />
      <aside
        aria-label="Monitoring topology"
        className="fixed top-14 bottom-0 left-0 z-30 flex w-72 max-w-[85vw] shrink-0 flex-col border-r border-border bg-surface-1 shadow-xl md:static md:inset-auto md:z-auto md:shadow-none"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-2.5">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Topology
          </span>
          <button
            type="button"
            onClick={toggleTopologyTree}
            aria-label="Collapse topology rail"
            title="Collapse topology rail"
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-2 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <CommonHierarchicalTree
            maxLevel="node"
            selectionMode="monitoring"
            nodeSearchScope="placed"
            searchPlaceholder="Search sites, rooms, racks, nodes…"
            hideCollapseButton
            resetOnUnmount={false}
            containerClassName="relative flex h-full min-h-0 flex-1 flex-col select-none"
            panelClassName="border-0 rounded-none bg-transparent p-3"
            emptyStateText="No infrastructure matched"
          />
        </div>
      </aside>
    </>
  );
}
