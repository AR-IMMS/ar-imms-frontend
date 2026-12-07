'use client';

import { useMemo } from 'react';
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
        name: siteQuery.data?.data.name ?? 'Loading site...',
        type: 'site',
        isLoading: siteQuery.isLoading,
      });
    } else if (selectedSiteCode) {
      list.push({ id: selectedSiteCode, name: selectedSiteCode, type: 'site' });
    }

    if (selectedRoomId) {
      list.push({
        id: selectedRoomId,
        name: roomQuery.data?.data.name ?? 'Loading room...',
        type: 'room',
        isLoading: roomQuery.isLoading,
      });
    } else if (selectedRoomCode) {
      list.push({ id: selectedRoomCode, name: selectedRoomCode, type: 'room' });
    }

    if (selectedRackId) {
      list.push({
        id: selectedRackId,
        name: rackQuery.data?.data.name ?? 'Loading rack...',
        type: 'rack',
        isLoading: rackQuery.isLoading,
      });
    }

    if (nodeId && selectedRackId) {
      list.push({
        id: nodeId,
        name: nodeQuery.data?.data.name ?? 'Loading node...',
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
      return <Loader2 className={`${sizeClass} text-cyan animate-spin`} />;
    }

    switch (type) {
      case 'site':
        return (
          <MapPin
            className={`${sizeClass} ${
              isActive ? 'text-purple-400' : 'text-purple-400/70'
            }`}
          />
        );
      case 'room':
        return (
          <Layers
            className={`${sizeClass} ${
              isActive ? 'text-cyan-400' : 'text-cyan-400/70'
            }`}
          />
        );
      case 'rack':
        return (
          <Server
            className={`${sizeClass} ${
              isActive ? 'text-emerald-400' : 'text-emerald-400/70'
            }`}
          />
        );
      case 'node':
        return (
          <Cpu
            className={`${sizeClass} ${
              isActive ? 'text-cyan-400' : 'text-slate-400'
            }`}
          />
        );
      default:
        return (
          <Database
            className={`${sizeClass} ${
              isActive ? 'text-cyan-400' : 'text-slate-400'
            }`}
          />
        );
    }
  };

  const isRootActive = breadcrumbs.length === 0;

  return (
    <nav
      aria-label="Workspace location"
      className={`h-9 px-4 flex items-center gap-2 border border-border bg-accent/50 backdrop-blur-md rounded-lg shrink-0 font-mono text-xs select-none z-10 transition-all ${className}`}
    >
      {/* Root Breadcrumb Item */}
      <button
        type="button"
        onClick={() => handleSegmentClick(-1)}
        className={`flex items-center gap-1.5 transition-colors duration-150 ${
          isRootActive
            ? 'text-cyan-ice font-bold cursor-default'
            : 'text-slate-500 hover:text-cyan-ice cursor-pointer'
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
            className="flex items-center gap-2 min-w-0"
          >
            <ChevronRight className="size-3 text-muted-foreground shrink-0" />
            <button
              type="button"
              onClick={() => handleSegmentClick(index)}
              disabled={isLast || item.isLoading}
              aria-current={isLast ? 'page' : undefined}
              className={`flex items-center gap-1.5 min-w-0 transition-colors duration-150 ${
                isLast
                  ? 'text-cyan-ice font-bold cursor-default'
                  : 'text-slate-500 hover:text-cyan-ice cursor-pointer'
              } ${item.isLoading ? 'animate-pulse opacity-75 cursor-wait' : ''}`}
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
