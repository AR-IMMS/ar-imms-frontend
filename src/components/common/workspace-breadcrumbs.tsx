'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import {
  useRoomQuery,
  useSiteQuery,
} from '@/hooks/asset/use-asset-topology-queries';
import { useAssetQuery, useRackQuery } from '@/hooks/asset/use-asset-queries';
import {
  ChevronRight,
  Database,
  MapPin,
  Layers,
  Server,
  Cpu,
  Loader2,
} from 'lucide-react';

export interface WorkspaceBreadcrumbsProps {
  className?: string;
}

type CrumbType = 'site' | 'room' | 'rack' | 'node';

export function WorkspaceBreadcrumbs({
  className = '',
}: WorkspaceBreadcrumbsProps) {
  const selectedSiteId = useAssetStore((s) => s.selectedSiteId);
  const selectedRoomId = useAssetStore((s) => s.selectedRoomId);
  const selectedRackId = useAssetStore((s) => s.selectedRackId);
  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  // Legacy code-based selection still written by Monitoring pages.
  const selectedSiteCode = useAssetStore((s) => s.selectedSiteCode);
  const selectedRoomCode = useAssetStore((s) => s.selectedRoomCode);
  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);

  const setSelectedSiteId = useAssetStore((s) => s.setSelectedSiteId);
  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setSelectedAssetId = useAssetStore((s) => s.setSelectedAssetId);
  const setSelectedSiteCode = useAssetStore((s) => s.setSelectedSiteCode);
  const setSelectedRoomCode = useAssetStore((s) => s.setSelectedRoomCode);
  const setSelectedNodeCode = useAssetStore((s) => s.setSelectedNodeCode);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);
  const resetSelection = useAssetStore((s) => s.resetSelection);

  const nodeId = selectedAssetId ?? selectedNodeCode;

  const siteQuery = useSiteQuery(selectedSiteId ?? '', !!selectedSiteId);
  const roomQuery = useRoomQuery(selectedRoomId ?? '', !!selectedRoomId);
  const rackQuery = useRackQuery(selectedRackId ?? '', !!selectedRackId);
  const nodeQuery = useAssetQuery(nodeId ?? '', !!nodeId);

  const breadcrumbs = useMemo(() => {
    const list: Array<{
      id: string;
      name: string;
      type: CrumbType;
      isLoading?: boolean;
    }> = [];

    if (selectedSiteId) {
      list.push({
        id: selectedSiteId,
        name: siteQuery.data?.data.name ?? 'Loading site…',
        type: 'site',
        isLoading: siteQuery.isLoading,
      });
    } else if (selectedSiteCode) {
      list.push({ id: selectedSiteCode, name: selectedSiteCode, type: 'site' });
    }

    if (selectedRoomId) {
      list.push({
        id: selectedRoomId,
        name: roomQuery.data?.data.name ?? 'Loading room…',
        type: 'room',
        isLoading: roomQuery.isLoading,
      });
    } else if (selectedRoomCode) {
      list.push({ id: selectedRoomCode, name: selectedRoomCode, type: 'room' });
    }

    if (selectedRackId) {
      list.push({
        id: selectedRackId,
        name: rackQuery.data?.data.name ?? 'Loading rack…',
        type: 'rack',
        isLoading: rackQuery.isLoading,
      });
    }

    if (nodeId && selectedRackId) {
      list.push({
        id: nodeId,
        name: nodeQuery.data?.data.name ?? 'Loading node…',
        type: 'node',
        isLoading: nodeQuery.isLoading,
      });
    }

    return list;
  }, [
    selectedSiteId,
    selectedSiteCode,
    selectedRoomId,
    selectedRoomCode,
    selectedRackId,
    nodeId,
    siteQuery.data,
    siteQuery.isLoading,
    roomQuery.data,
    roomQuery.isLoading,
    rackQuery.data,
    rackQuery.isLoading,
    nodeQuery.data,
    nodeQuery.isLoading,
  ]);

  const handleSegmentClick = (index: number) => {
    if (index === -1) {
      resetSelection();
      return;
    }

    const clickedItem = breadcrumbs[index];

    if (clickedItem.type === 'site') {
      if (selectedSiteId) {
        setSelectedSiteId(selectedSiteId);
      } else {
        setSelectedSiteCode(selectedSiteCode);
        setActivePanelType('site');
      }
    } else if (clickedItem.type === 'room') {
      if (selectedRoomId) {
        setSelectedRoomId(selectedRoomId, selectedSiteId);
      } else {
        setSelectedSiteCode(selectedSiteCode);
        setSelectedRoomCode(selectedRoomCode);
        setActivePanelType(null);
      }
    } else if (clickedItem.type === 'rack') {
      if (selectedRoomId) {
        setSelectedRoomId(selectedRoomId, selectedSiteId);
      } else {
        setSelectedSiteCode(selectedSiteCode);
        setSelectedRoomCode(selectedRoomCode);
      }
      setSelectedNodeCode(null);
      setSelectedAssetId(null);
      setSelectedRackId(clickedItem.id);
      setActivePanelType('rack');
    } else if (clickedItem.type === 'node') {
      setSelectedAssetId(clickedItem.id);
      setSelectedNodeCode(clickedItem.id);
      setActivePanelType('node');
    }
  };

  const getIcon = (type: string, isActive: boolean, isLoading?: boolean) => {
    const sizeClass = 'size-3.5 shrink-0';

    if (isLoading) {
      return (
        <Loader2
          className={`${sizeClass} text-primary animate-spin`}
          aria-hidden="true"
        />
      );
    }

    switch (type) {
      case 'site':
        return (
          <MapPin
            className={`${sizeClass} ${
              isActive ? 'text-entity-site' : 'text-entity-site/75'
            }`}
            aria-hidden="true"
          />
        );
      case 'room':
        return (
          <Layers
            className={`${sizeClass} ${
              isActive ? 'text-entity-room' : 'text-entity-room/75'
            }`}
            aria-hidden="true"
          />
        );
      case 'rack':
        return (
          <Server
            className={`${sizeClass} ${
              isActive ? 'text-entity-rack' : 'text-entity-rack/75'
            }`}
            aria-hidden="true"
          />
        );
      case 'node':
        return (
          <Cpu
            className={`${sizeClass} ${
              isActive ? 'text-entity-node' : 'text-entity-node/75'
            }`}
            aria-hidden="true"
          />
        );
      default:
        return (
          <Database
            className={`${sizeClass} ${
              isActive ? 'text-primary' : 'text-muted-foreground'
            }`}
            aria-hidden="true"
          />
        );
    }
  };

  const isRootActive = breadcrumbs.length === 0;

  return (
    <nav
      aria-label="Workspace location"
      className={cn(
        'flex h-9 min-w-0 flex-1 items-center gap-1.5 overflow-hidden rounded-md border border-border bg-surface-1 px-3 text-xs select-none',
        className
      )}
    >
      {/* Root Breadcrumb Item */}
      <button
        type="button"
        onClick={() => handleSegmentClick(-1)}
        className={`flex shrink-0 items-center gap-1.5 rounded px-1.5 py-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          isRootActive
            ? 'font-semibold text-foreground cursor-default'
            : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer'
        }`}
        disabled={isRootActive}
      >
        {getIcon('root', isRootActive)}
        <span>Workspace</span>
      </button>

      {/* Path Breadcrumb Items */}
      {breadcrumbs.map((item, index) => {
        const isLast = index === breadcrumbs.length - 1;
        return (
          <div
            key={`${item.type}-${item.id}`}
            className="flex min-w-0 items-center gap-1"
          >
            <ChevronRight
              className="size-3.5 shrink-0 text-muted-foreground/70"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={() => handleSegmentClick(index)}
              disabled={isLast || item.isLoading}
              aria-current={isLast ? 'page' : undefined}
              className={`flex min-w-0 items-center gap-1.5 rounded px-1.5 py-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isLast
                  ? 'font-semibold text-foreground cursor-default'
                  : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer'
              } ${item.isLoading ? 'opacity-70 cursor-wait' : ''}`}
            >
              {getIcon(item.type, isLast, item.isLoading)}
              <span className="truncate">{item.name}</span>
            </button>
          </div>
        );
      })}
    </nav>
  );
}

export function WorkspaceBreadcrumbBar() {
  return (
    <div className="flex min-w-0 shrink-0 items-center border-b border-border bg-surface-1/70 px-4 py-1.5">
      <WorkspaceBreadcrumbs className="max-w-full border-0 bg-transparent px-0 shadow-none" />
    </div>
  );
}
