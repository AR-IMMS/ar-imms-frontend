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
  onSelectNode,
  onDragNodeStart,
  onDragEnd,
}: RackNodeListProps) {
  if (isLoading) {
    return (
      <div className="space-y-1" aria-busy="true">
        <div className="h-6 rounded bg-white/5 light:bg-black/5 animate-pulse" />
        <div className="h-6 rounded bg-white/5 light:bg-black/5 animate-pulse" />
      </div>
    );
  }

  if (nodes.length === 0) {
    return (
      <div className="text-center py-5 font-mono text-[9px] text-muted-foreground/45">
        NO ASSETS PLACED
      </div>
    );
  }

  return (
    <div className="space-y-1 max-h-52 overflow-y-auto custom-scrollbar pr-0.5">
      {nodes.map((node) => {
        const dotClass = ASSET_LIFECYCLE_DOT[node.lifecycle_state];
        const borderClass = ASSET_LIFECYCLE_BORDER[node.lifecycle_state];
        const isSelected =
          selectedAssetId === node.id || selectedNodeCode === node.id;
        const uPos = node.current_placement?.u_position ?? null;

        return (
          <button
            key={node.id}
            type="button"
            draggable={isInteractive}
            onDragStart={(e) => onDragNodeStart(e, node.id, uPos)}
            onDragEnd={onDragEnd}
            onClick={(e) => {
              e.stopPropagation();
              if (!isWalkwayEditMode) {
                onSelectNode(node.id, isSelected);
              }
            }}
            className={`draggable-node flex w-full items-center gap-2 rounded border px-2 py-1 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan ${
              isSelected
                ? 'border-cyan bg-cyan/20 light:bg-primary light:text-white'
                : `${borderClass} bg-accent/70 light:bg-background hover:border-cyan/50 hover:bg-cyan/10`
            }`}
          >
            <span className={`size-1.5 shrink-0 rounded-full ${dotClass}`} />
            <span className="font-mono grow truncate text-[9px] text-foreground/85">
              {node.name}
            </span>
            <span className="font-mono text-[8px] tabular-nums text-muted-foreground shrink-0">
              {uPos !== null ? `U${uPos}` : 'U--'}
            </span>
          </button>
        );
      })}
    </div>
  );
}
