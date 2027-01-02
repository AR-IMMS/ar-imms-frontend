'use client';

import { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import type { GraphEdge, GraphNode } from '@/types/asset-graph';
import {
  GRAPH_EDGE_KIND_LABEL,
  GRAPH_NODE_KIND_META,
} from '../../lib/incident-domain-constants';

interface PositionedNode {
  node: GraphNode;
  hop: number;
  x: number;
  y: number;
}

const NODE_WIDTH = 220;
const NODE_HEIGHT = 56;
const COL_GAP = 320;
const ROW_GAP = 80;
const PAD_X = 32;
const PAD_Y = 44;

function computeNodePositions(
  nodes: GraphNode[],
  hopMap: Map<string, number>
): { positioned: PositionedNode[]; width: number; height: number } {
  const columns = new Map<number, GraphNode[]>();

  for (const node of nodes) {
    const hop = hopMap.get(node.asset_ref) ?? 0;
    const list = columns.get(hop) ?? [];
    list.push(node);
    columns.set(hop, list);
  }

  const sortedHops = Array.from(columns.keys()).sort((a, b) => a - b);
  const maxRows = Math.max(
    1,
    ...sortedHops.map((hop) => columns.get(hop)?.length ?? 1)
  );

  const positioned: PositionedNode[] = [];
  sortedHops.forEach((hop, colIndex) => {
    const group = columns.get(hop) ?? [];
    const totalHeight = group.length * NODE_HEIGHT + (group.length - 1) * 22;
    const canvasInnerHeight = maxRows * ROW_GAP;
    const startY = PAD_Y + Math.max(0, (canvasInnerHeight - totalHeight) / 2);

    group.forEach((node, rowIndex) => {
      positioned.push({
        node,
        hop,
        x: PAD_X + colIndex * COL_GAP,
        y: startY + rowIndex * ROW_GAP,
      });
    });
  });

  const width = Math.max(540, PAD_X * 2 + Math.max(1, sortedHops.length) * COL_GAP - 50);
  const height = Math.max(280, PAD_Y * 2 + maxRows * ROW_GAP);
  return { positioned, width, height };
}

export function AssetGraphSvg({
  nodes,
  edges,
  hopMap,
  rootAssetRef,
  selectedAssetRef,
  onSelectNode,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  hopMap: Map<string, number>;
  rootAssetRef?: string | null;
  selectedAssetRef?: string | null;
  onSelectNode: (_assetRef: string) => void;
}) {
  const [zoom, setZoom] = useState(1);

  const { positioned, width, height } = useMemo(
    () => computeNodePositions(nodes, hopMap),
    [hopMap, nodes]
  );

  const posByRef = useMemo(() => {
    const map = new Map<string, PositionedNode>();
    for (const item of positioned) {
      map.set(item.node.asset_ref, item);
    }
    return map;
  }, [positioned]);

  const hopColumns = useMemo(() => {
    const hops = Array.from(new Set(positioned.map((p) => p.hop))).sort(
      (a, b) => a - b
    );
    return hops.map((hop, idx) => ({
      hop,
      x: PAD_X + idx * COL_GAP,
    }));
  }, [positioned]);

  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-background blueprint-grid">
      <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-md border border-border bg-surface-1 p-1 shadow-xs">
        <button
          type="button"
          aria-label="Zoom out graph"
          onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
          className="inline-flex size-7 cursor-pointer items-center justify-center rounded text-muted-foreground hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ZoomOut className="size-3.5" />
        </button>
        <span className="min-w-11 text-center font-mono text-xs tabular-nums text-foreground">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          aria-label="Zoom in graph"
          onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
          className="inline-flex size-7 cursor-pointer items-center justify-center rounded text-muted-foreground hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ZoomIn className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label="Reset graph zoom"
          onClick={() => setZoom(1)}
          className="inline-flex size-7 cursor-pointer items-center justify-center rounded text-muted-foreground hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>

      <div className="custom-scrollbar max-h-[420px] overflow-auto p-2">
        <svg
          width={Math.round(width * zoom)}
          height={Math.round(height * zoom)}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Asset dependency and blast radius graph"
          className="block"
        >
          {hopColumns.map(({ hop, x }) => (
            <text
              key={hop}
              x={x}
              y={22}
              className="fill-muted-foreground font-mono text-[12px] font-semibold"
            >
              {hop === 0 ? 'HOP 0 · ROOT' : `HOP ${hop}`}
            </text>
          ))}

          {edges.map((edge) => {
            const src = posByRef.get(edge.src_asset_ref);
            const dst = posByRef.get(edge.dst_asset_ref);
            if (!src || !dst) return null;

            const startX = src.x + NODE_WIDTH;
            const startY = src.y + NODE_HEIGHT / 2;
            const endX = dst.x;
            const endY = dst.y + NODE_HEIGHT / 2;
            const midX = (startX + endX) / 2;
            const midY = (startY + endY) / 2;
            const labelText = GRAPH_EDGE_KIND_LABEL[edge.kind];
            const labelWidth = Math.max(58, labelText.length * 7.5 + 14);
            const isHighlighted =
              selectedAssetRef === edge.src_asset_ref ||
              selectedAssetRef === edge.dst_asset_ref;

            return (
              <g key={edge.edge_id}>
                <path
                  d={`M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`}
                  fill="none"
                  stroke={isHighlighted ? 'var(--primary)' : 'var(--border)'}
                  strokeWidth={isHighlighted ? 2 : 1.5}
                  strokeDasharray={edge.evidence === 'observed' ? '5 4' : undefined}
                />
                <rect
                  x={midX - labelWidth / 2}
                  y={midY - 10}
                  width={labelWidth}
                  height={20}
                  rx={4}
                  fill="var(--surface-1)"
                  stroke="var(--border)"
                  strokeWidth={1}
                />
                <text
                  x={midX}
                  y={midY + 4}
                  textAnchor="middle"
                  className="fill-muted-foreground font-mono text-[12px]"
                >
                  {labelText}
                </text>
              </g>
            );
          })}

          {positioned.map(({ node, x, y }) => {
            const meta = GRAPH_NODE_KIND_META[node.kind];
            const isRoot = rootAssetRef === node.asset_ref;
            const isSelected = selectedAssetRef === node.asset_ref;

            return (
              <g
                key={node.asset_ref}
                transform={`translate(${x}, ${y})`}
                onClick={() => onSelectNode(node.asset_ref)}
                className="cursor-pointer"
              >
                <rect
                  width={NODE_WIDTH}
                  height={NODE_HEIGHT}
                  rx={6}
                  fill="var(--surface-1)"
                  stroke={
                    isSelected
                      ? 'var(--primary)'
                      : isRoot
                        ? 'var(--critical)'
                        : meta.strokeVar
                  }
                  strokeWidth={isSelected || isRoot ? 2 : 1.25}
                />
                <text
                  x={12}
                  y={22}
                  className="fill-foreground font-sans text-[12px] font-semibold"
                >
                  {node.name.length > 24
                    ? `${node.name.slice(0, 23)}…`
                    : node.name}
                </text>
                <text
                  x={12}
                  y={40}
                  className="fill-muted-foreground font-mono text-[12px]"
                >
                  {node.kind} ·{' '}
                  {node.asset_ref.length > 14
                    ? `${node.asset_ref.slice(0, 13)}…`
                    : node.asset_ref}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-1 px-4 py-2 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 bg-muted-foreground" />
            <span>Declared edge</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 border-t border-dashed border-muted-foreground" />
            <span>Observed edge</span>
          </span>
        </div>
        <span className="font-mono">Click any node to inspect metadata</span>
      </div>
    </div>
  );
}
