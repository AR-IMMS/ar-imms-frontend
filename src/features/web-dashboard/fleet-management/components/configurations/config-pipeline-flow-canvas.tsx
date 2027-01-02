'use client';

import '@xyflow/react/dist/style.css';

import {
  Background,
  BackgroundVariant,
  BaseEdge,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useViewport,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import {
  ArrowRightToLine,
  CheckCircle2,
  Cpu,
  Maximize2,
  Minus,
  Plus,
  Puzzle,
  Radio,
  Send,
} from 'lucide-react';
import { useEffect, useMemo } from 'react';
import type { FleetComponentKind } from '@/types/fleet-config';
import type {
  ParsedPipeline,
  ParsedPipelineNode,
} from '../../lib/fleet-pipeline-graph-parser';

const KIND_ACCENT: Record<
  'receiver' | 'processor' | 'exporter',
  {
    stripe: string;
    icon: string;
  }
> = {
  receiver: {
    stripe: 'bg-emerald-500',
    icon: 'text-emerald-400 light:text-emerald-700',
  },
  processor: {
    stripe: 'bg-amber-500',
    icon: 'text-amber-400 light:text-amber-700',
  },
  exporter: {
    stripe: 'bg-sky-500',
    icon: 'text-sky-400 light:text-sky-700',
  },
};

const NODE_WIDTH = 244;
const NODE_HEIGHT = 76;
const COL_GAP = 104;
const ROW_GAP = 40;
const HEADER_OFFSET_Y = 30;
const EDGE_COLOR = '#38bdf8';
const FIT_VIEW_FULL = { padding: 0.28, maxZoom: 0.95 };
const FIT_VIEW_SPLIT = { padding: 0.22, maxZoom: 0.9 };

interface PipelineNodeData extends Record<string, unknown> {
  nodeKey: string;
  kind: 'receiver' | 'processor' | 'exporter';
  summaryLines: string[];
  selected: boolean;
  isDeclared: boolean;
  hasIncoming: boolean;
  hasOutgoing: boolean;
}

interface ColumnHeaderData extends Record<string, unknown> {
  label: string;
}

type PipelineFlowNode = Node<PipelineNodeData, 'pipelineNode'>;
type ColumnHeaderFlowNode = Node<ColumnHeaderData, 'columnHeader'>;
type GraphFlowNode = PipelineFlowNode | ColumnHeaderFlowNode;

export function renderComponentKindIcon(
  kind: FleetComponentKind,
  className: string
) {
  if (kind === 'receiver')
    return <Radio className={className} aria-hidden="true" />;
  if (kind === 'processor')
    return <Cpu className={className} aria-hidden="true" />;
  if (kind === 'exporter')
    return <Send className={className} aria-hidden="true" />;
  if (kind === 'extension')
    return <Puzzle className={className} aria-hidden="true" />;
  return <ArrowRightToLine className={className} aria-hidden="true" />;
}

function ColumnHeaderNode({ data }: NodeProps<ColumnHeaderFlowNode>) {
  return (
    <div className="pointer-events-none select-none font-mono text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
      {data.label}
    </div>
  );
}

function PipelineComponentNode({ data }: NodeProps<PipelineFlowNode>) {
  const accent = KIND_ACCENT[data.kind];
  return (
    <div
      className={`relative flex min-h-[76px] w-[244px] overflow-hidden rounded-lg border bg-surface-1/95 shadow-sm transition-colors ${
        data.selected
          ? 'border-primary ring-2 ring-primary/35'
          : data.isDeclared
            ? 'border-border hover:border-primary/50'
            : 'border-dashed border-amber/60'
      }`}
    >
      <div className={`w-[3px] shrink-0 ${accent.stripe}`} aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col justify-center px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {renderComponentKindIcon(
              data.kind,
              `size-4 shrink-0 ${accent.icon}`
            )}
            <span
              title={data.nodeKey}
              className="truncate font-mono text-[13px] font-semibold text-foreground"
            >
              {data.nodeKey}
            </span>
          </div>
          {data.kind === 'exporter' ? (
            <CheckCircle2
              className="size-3.5 shrink-0 text-emerald-400 light:text-emerald-700"
              aria-hidden="true"
            />
          ) : null}
        </div>
        {data.summaryLines.length > 0 ? (
          <div className="mt-1 space-y-0.5 pl-6">
            {data.summaryLines.map((line) => (
              <div
                key={line}
                title={line}
                className="truncate font-mono text-[11px] leading-tight text-muted-foreground"
              >
                {line}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-1 pl-6 font-mono text-[11px] text-muted-foreground/70">
            {data.isDeclared ? 'default config' : 'not defined in YAML'}
          </div>
        )}
      </div>

      {data.hasIncoming ? (
        <Handle
          type="target"
          position={Position.Left}
          className="!size-2.5 !border-2 !border-background !bg-primary"
        />
      ) : null}
      {data.hasOutgoing ? (
        <Handle
          type="source"
          position={Position.Right}
          className="!size-2.5 !border-2 !border-background !bg-primary"
        />
      ) : null}
    </div>
  );
}

/**
 * Draws a rounded orthogonal S-turn path from the right handle of processor[i]
 * around through the vertical gap into the left handle of processor[i+1].
 */
function ProcessorStepEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  markerEnd,
  style,
}: EdgeProps) {
  const gutter = 24;
  const xRight = sourceX + gutter;
  const xLeft = targetX - gutter;
  const midY = (sourceY + targetY) / 2;
  const r = Math.max(0, Math.min(12, Math.abs(midY - sourceY) / 2, gutter / 2));

  const edgePath = [
    `M ${sourceX} ${sourceY}`,
    `L ${xRight - r} ${sourceY}`,
    `Q ${xRight} ${sourceY} ${xRight} ${sourceY + r}`,
    `L ${xRight} ${midY - r}`,
    `Q ${xRight} ${midY} ${xRight - r} ${midY}`,
    `L ${xLeft + r} ${midY}`,
    `Q ${xLeft} ${midY} ${xLeft} ${midY + r}`,
    `L ${xLeft} ${targetY - r}`,
    `Q ${xLeft} ${targetY} ${xLeft + r} ${targetY}`,
    `L ${targetX} ${targetY}`,
  ].join(' ');

  return (
    <BaseEdge id={id} path={edgePath} markerEnd={markerEnd} style={style} />
  );
}

const NODE_TYPES = {
  pipelineNode: PipelineComponentNode,
  columnHeader: ColumnHeaderNode,
};

const EDGE_TYPES = {
  processorStep: ProcessorStepEdge,
};

function buildPipelineFlowElements(
  pipeline: ParsedPipeline,
  nodesByKind: Record<FleetComponentKind, Record<string, ParsedPipelineNode>>,
  selectedNodeId: string | null
): { nodes: GraphFlowNode[]; edges: Edge[] } {
  const flowNodes: GraphFlowNode[] = [];
  const edges: Edge[] = [];

  const receiverCount = pipeline.receivers.length;
  const processorCount = pipeline.processors.length;
  const exporterCount = pipeline.exporters.length;
  const maxVertical = Math.max(1, receiverCount, processorCount, exporterCount);
  const centerY = (maxVertical * NODE_HEIGHT + (maxVertical - 1) * ROW_GAP) / 2;

  const stepX = NODE_WIDTH + COL_GAP;
  let colIndex = 0;

  const receiverCol = receiverCount > 0 ? colIndex++ : -1;
  const processorCol = processorCount > 0 ? colIndex++ : -1;
  const exporterCol = exporterCount > 0 ? colIndex++ : -1;

  const makeStackY = (index: number, count: number) => {
    const stackHeight = count * NODE_HEIGHT + Math.max(0, count - 1) * ROW_GAP;
    return centerY - stackHeight / 2 + index * (NODE_HEIGHT + ROW_GAP);
  };

  const pushHeader = (
    id: string,
    label: string,
    col: number,
    count: number
  ) => {
    flowNodes.push({
      id,
      type: 'columnHeader',
      position: {
        x: col * stepX,
        y: makeStackY(0, count) - HEADER_OFFSET_Y,
      },
      data: { label },
      selectable: false,
      draggable: false,
      focusable: false,
    });
  };

  if (receiverCount > 0) {
    pushHeader('header:receivers', 'RECEIVERS', receiverCol, receiverCount);
  }
  if (processorCount > 0) {
    pushHeader('header:processors', 'PROCESSORS', processorCol, processorCount);
  }
  if (exporterCount > 0) {
    pushHeader('header:exporters', 'EXPORTERS', exporterCol, exporterCount);
  }

  pipeline.receivers.forEach((key, idx) => {
    const parsed = nodesByKind.receiver[key];
    const id = `receiver:${key}`;
    flowNodes.push({
      id,
      type: 'pipelineNode',
      position: {
        x: receiverCol * stepX,
        y: makeStackY(idx, receiverCount),
      },
      data: {
        nodeKey: key,
        kind: 'receiver',
        summaryLines: parsed?.summaryLines ?? [],
        selected: selectedNodeId === id,
        isDeclared: Boolean(parsed),
        hasIncoming: false,
        hasOutgoing: processorCount > 0 || exporterCount > 0,
      },
    });
  });

  pipeline.processors.forEach((key, idx) => {
    const parsed = nodesByKind.processor[key];
    const id = `processor:${key}`;
    flowNodes.push({
      id,
      type: 'pipelineNode',
      position: {
        x: processorCol * stepX,
        y: makeStackY(idx, processorCount),
      },
      data: {
        nodeKey: key,
        kind: 'processor',
        summaryLines: parsed?.summaryLines ?? [],
        selected: selectedNodeId === id,
        isDeclared: Boolean(parsed),
        hasIncoming: receiverCount > 0 || idx > 0,
        hasOutgoing: idx < processorCount - 1 || exporterCount > 0,
      },
    });
  });

  pipeline.exporters.forEach((key, idx) => {
    const parsed = nodesByKind.exporter[key];
    const id = `exporter:${key}`;
    flowNodes.push({
      id,
      type: 'pipelineNode',
      position: {
        x: exporterCol * stepX,
        y: makeStackY(idx, exporterCount),
      },
      data: {
        nodeKey: key,
        kind: 'exporter',
        summaryLines: parsed?.summaryLines ?? [],
        selected: selectedNodeId === id,
        isDeclared: Boolean(parsed),
        hasIncoming: receiverCount > 0 || processorCount > 0,
        hasOutgoing: false,
      },
    });
  });

  const sharedEdgeStyle = {
    stroke: EDGE_COLOR,
    strokeWidth: 1.6,
    opacity: 0.85,
  };
  const sharedMarker = {
    type: MarkerType.ArrowClosed,
    width: 12,
    height: 12,
    color: EDGE_COLOR,
  };

  const makeCurveEdge = (source: string, target: string): Edge => ({
    id: `${source}->${target}`,
    source,
    target,
    type: 'default',
    style: sharedEdgeStyle,
    markerEnd: sharedMarker,
  });

  if (processorCount > 0) {
    const firstProcId = `processor:${pipeline.processors[0]}`;
    pipeline.receivers.forEach((key) => {
      edges.push(makeCurveEdge(`receiver:${key}`, firstProcId));
    });
    for (let i = 0; i < processorCount - 1; i += 1) {
      const source = `processor:${pipeline.processors[i]}`;
      const target = `processor:${pipeline.processors[i + 1]}`;
      edges.push({
        id: `${source}->${target}`,
        source,
        target,
        type: 'processorStep',
        style: sharedEdgeStyle,
        markerEnd: sharedMarker,
      });
    }
    const lastProcId = `processor:${pipeline.processors[processorCount - 1]}`;
    pipeline.exporters.forEach((key) => {
      edges.push(makeCurveEdge(lastProcId, `exporter:${key}`));
    });
  } else {
    pipeline.receivers.forEach((rKey) => {
      pipeline.exporters.forEach((eKey) => {
        edges.push(makeCurveEdge(`receiver:${rKey}`, `exporter:${eKey}`));
      });
    });
  }

  return { nodes: flowNodes, edges };
}

function ZoomControlsOverlay({ isSplit }: { isSplit: boolean }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();
  const percent = Math.round(zoom * 100);
  const fitOpts = isSplit ? FIT_VIEW_SPLIT : FIT_VIEW_FULL;

  return (
    <div className="absolute right-3 bottom-3 z-10 inline-flex items-center overflow-hidden rounded-md border border-border bg-surface-1/95 shadow-sm backdrop-blur-sm">
      <button
        type="button"
        onClick={() => void zoomOut({ duration: 150 })}
        aria-label="Zoom out pipeline graph"
        className="inline-flex size-7 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
      >
        <Minus className="size-3.5" aria-hidden="true" />
      </button>
      <span className="min-w-12 border-x border-border px-2 text-center font-mono text-[11px] font-medium tabular-nums text-foreground">
        {percent}%
      </span>
      <button
        type="button"
        onClick={() => void zoomIn({ duration: 150 })}
        aria-label="Zoom in pipeline graph"
        className="inline-flex size-7 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
      >
        <Plus className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => void fitView({ ...fitOpts, duration: 200 })}
        aria-label="Fit pipeline graph to view"
        title="Fit to view"
        className="inline-flex size-7 cursor-pointer items-center justify-center border-l border-border text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
      >
        <Maximize2 className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function FitViewOnPipelineChange({
  fitKey,
  isSplit,
}: {
  fitKey: string;
  isSplit: boolean;
}) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    const fitOpts = isSplit ? FIT_VIEW_SPLIT : FIT_VIEW_FULL;
    let timer: number | undefined;
    const raf = window.requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        void fitView({ ...fitOpts, duration: 220 });
      }, 50);
    });
    return () => {
      window.cancelAnimationFrame(raf);
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [fitView, fitKey, isSplit]);
  return null;
}

interface ConfigPipelineFlowCanvasProps {
  pipeline: ParsedPipeline;
  nodesByKind: Record<FleetComponentKind, Record<string, ParsedPipelineNode>>;
  selectedNodeId: string | null;
  layoutKey?: string;
  onToggleNode: (_nodeId: string) => void;
  onClearSelection: () => void;
}

export function ConfigPipelineFlowCanvas({
  pipeline,
  nodesByKind,
  selectedNodeId,
  layoutKey = 'full',
  onToggleNode,
  onClearSelection,
}: ConfigPipelineFlowCanvasProps) {
  const { nodes, edges } = useMemo(
    () => buildPipelineFlowElements(pipeline, nodesByKind, selectedNodeId),
    [nodesByKind, pipeline, selectedNodeId]
  );

  if (nodes.length === 0) {
    return null;
  }

  const isSplit = layoutKey === 'split';
  const fitOpts = isSplit ? FIT_VIEW_SPLIT : FIT_VIEW_FULL;

  return (
    <ReactFlowProvider>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        style={{ backgroundColor: 'var(--background)' }}
        className="!bg-background"
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        zoomOnScroll
        panOnDrag
        fitView
        fitViewOptions={fitOpts}
        minZoom={0.4}
        maxZoom={1.8}
        attributionPosition="bottom-left"
        onNodeClick={(_, node) => {
          if (node.type === 'pipelineNode') {
            onToggleNode(node.id);
          }
        }}
        onPaneClick={onClearSelection}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1.25}
          bgColor="var(--background)"
          color="var(--border)"
          patternClassName="opacity-60"
        />
        <FitViewOnPipelineChange
          fitKey={`${pipeline.name}:${layoutKey}`}
          isSplit={isSplit}
        />
        <ZoomControlsOverlay isSplit={isSplit} />
      </ReactFlow>
    </ReactFlowProvider>
  );
}
