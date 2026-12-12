'use client';

import type { AssetApiAsset } from '@/types/assets';
import {
  ASSET_LIFECYCLE_BORDER,
  ASSET_LIFECYCLE_DOT,
} from '../../lib/constant';

interface RackNodeListProps {
  nodes: AssetApiAsset[];
  isLoading: boolean;
  isInteractive: boolean;
  isWalkwayEditMode: boolean;
  selectedAssetId: string | null;
  selectedNodeCode: string | null;
  pendingNodeIds?: ReadonlySet<string>;
  onSelectNode: (_nodeId: string, _isSelected: boolean) => void;
  onDragNodeStart: (
    _e: React.DragEvent,
    _assetId: string,
    _uPosition: number | null
  ) => void;
  onDragEnd: () => void;
}

export function RackNodeList({
  nodes,
  isLoading,
  isInteractive,
  isWalkwayEditMode,
  selectedAssetId,
  selectedNodeCode,
  pendingNodeIds,
  onSelectNode,
  onDragNodeStart,
  onDragEnd,
}: RackNodeListProps) {
  if (isLoading) {
    return (
      <div className="space-y-1.5" aria-busy="true">
        <div className="h-7 rounded-md bg-surface-2 animate-pulse" />
        <div className="h-7 rounded-md bg-surface-2 animate-pulse" />
      </div>
    );
  }

  if (nodes.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border py-4 text-center text-xs text-muted-foreground">
        No assets placed
      </div>
    );
  }

  return (
    <div className="max-h-48 space-y-1 overflow-y-auto pr-0.5 custom-scrollbar">
      {nodes.map((node) => {
        const dotClass = ASSET_LIFECYCLE_DOT[node.lifecycle_state];
        const borderClass = ASSET_LIFECYCLE_BORDER[node.lifecycle_state];
        const isSelected =
          selectedAssetId === node.id || selectedNodeCode === node.id;
        const uPos = node.current_placement?.u_position ?? null;
        const hasPendingOp = pendingNodeIds?.has(node.id) ?? false;
        const canDragNode = isInteractive && !hasPendingOp;

        return (
          <button
            key={node.id}
            type="button"
            draggable={canDragNode}
            title={
              hasPendingOp
                ? 'Resolve pending Fleet gate operation first'
                : undefined
            }
            onDragStart={(e) => onDragNodeStart(e, node.id, uPos)}
            onDragEnd={onDragEnd}
            onClick={(e) => {
              e.stopPropagation();
              if (!isWalkwayEditMode) {
                onSelectNode(node.id, isSelected);
              }
            }}
            className={`draggable-node flex w-full cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isSelected
                ? 'border-primary bg-primary/15 font-medium text-foreground'
                : `${borderClass} bg-surface-2/70 text-foreground hover:bg-surface-2`
            }`}
          >
            <span
              className={`size-2 shrink-0 rounded-full ${hasPendingOp ? 'bg-amber' : dotClass}`}
              aria-hidden="true"
            />
            <span className="grow truncate  max-w-27">{node.name}</span>
            <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
              {uPos !== null ? `U${uPos}` : 'U--'}
            </span>
          </button>
        );
      })}
    </div>
  );
}
