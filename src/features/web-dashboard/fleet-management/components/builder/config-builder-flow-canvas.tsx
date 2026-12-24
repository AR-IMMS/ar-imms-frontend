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
  CheckCircle2,
  Eye,
  Lock,
  Maximize2,
  Minus,
  Plus,
  Puzzle,
} from 'lucide-react';
import { useEffect, useMemo } from 'react';
import type {
  FleetComposerGraph,
  FleetComposerSignal,
} from '@/types/fleet-config';
import {
  FLEET_COMPOSER_SIGNALS,
  FLEET_SIGNAL_LABEL,
} from '../../lib/fleet-composer-constants';
import { isManagedEgressNode } from '../../lib/fleet-composer-egress';
import {
  getGraphNodes,
  getNodeKey,
  getPipelineKeys,
  type FleetNodeRef,
} from '../../lib/fleet-composer-graph';
import { formatComposerNodeSummaryLines } from '../../lib/fleet-config-builder-utils';
import { renderComponentKindIcon } from '../configurations/config-pipeline-flow-canvas';

const KIND_ACCENT: Record<
  'receiver' | 'processor' | 'exporter',
  { stripe: string; icon: string }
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

const SIGNAL_DOT_CLASS: Record<FleetComposerSignal, string> = {
  metrics: 'bg-sky-400',
  logs: 'bg-emerald-400',
  traces: 'bg-violet-400',
};

const NODE_WIDTH = 228;
const NODE_HEIGHT = 74;
const COL_GAP = 86;
const ROW_GAP = 34;
const HEADER_OFFSET_Y = 28;
const EDGE_COLOR = '#38bdf8';
const FIT_VIEW_OPTS = { padding: 0.25, maxZoom: 0.95 };

interface BuilderNodeData extends Record<string, unknown> {
  nodeKey: string;
  kind: 'receiver' | 'processor' | 'exporter';
  summaryLines: string[];
  selected: boolean;
  locked: boolean;
  hasIncoming: boolean;
  hasOutgoing: boolean;
}

interface ColumnHeaderData extends Record<string, unknown> {
  label: string;
}

type BuilderFlowNode = Node<BuilderNodeData, 'builderNode'>;
type HeaderFlowNode = Node<ColumnHeaderData, 'columnHeader'>;
type CanvasFlowNode = BuilderFlowNode | HeaderFlowNode;

function ColumnHeaderNode({ data }: NodeProps<HeaderFlowNode>) {
  return (
    <div className="pointer-events-none select-none font-mono text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
      {data.label}
    </div>
  );
}

function BuilderComponentNode({ data }: NodeProps<BuilderFlowNode>) {
  const accent = KIND_ACCENT[data.kind];
  return (
    <div
      className={`relative flex min-h-[74px] w-[228px] overflow-hidden rounded-lg border bg-surface-1/95 shadow-sm transition-colors ${
        data.selected
          ? 'border-primary ring-2 ring-primary/35'
          : 'border-border hover:border-primary/50'
      }`}
    >
      <div className={`w-[3px] shrink-0 ${accent.stripe}`} aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col justify-center px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {renderComponentKindIcon(
              data.kind,
              `size-3.5 shrink-0 ${accent.icon}`
            )}
            <span
              title={data.nodeKey}
              className="truncate font-mono text-xs font-semibold text-foreground"
            >
              {data.nodeKey}
            </span>
          </div>
          {data.locked ? (
            <Lock
              className="size-3 shrink-0 text-amber"
              aria-label="Managed egress"
            />
          ) : data.kind === 'exporter' ? (
            <CheckCircle2
              className="size-3.5 shrink-0 text-emerald-400 light:text-emerald-700"
              aria-hidden="true"
            />
          ) : null}
        </div>
        {data.summaryLines.length > 0 ? (
          <div className="mt-1 space-y-0.5 pl-5">
            {data.summaryLines.map((line) => (
              <div
                key={line}
                title={line}
                className="truncate font-mono text-[10px] leading-tight text-muted-foreground"
              >
                {line}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-1 pl-5 font-mono text-[10px] text-muted-foreground/70">
            default config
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

function ProcessorStepEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  markerEnd,
  style,
}: EdgeProps) {
  const gutter = 22;
  const xRight = sourceX + gutter;
  const xLeft = targetX - gutter;
  const midY = (sourceY + targetY) / 2;
  const r = Math.max(0, Math.min(10, Math.abs(midY - sourceY) / 2, gutter / 2));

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
  builderNode: BuilderComponentNode,
  columnHeader: ColumnHeaderNode,
};

const EDGE_TYPES = {
  processorStep: ProcessorStepEdge,
};

function buildCanvasElements(
  graph: FleetComposerGraph,
  signal: FleetComposerSignal,
  selectedNode: FleetNodeRef | null
): { nodes: CanvasFlowNode[]; edges: Edge[] } {
  const receivers = getPipelineKeys(graph, signal, 'receiver');
  const processors = getPipelineKeys(graph, signal, 'processor');
  const exporters = getPipelineKeys(graph, signal, 'exporter');

  if (
    receivers.length === 0 &&
    processors.length === 0 &&
    exporters.length === 0
  ) {
    return { nodes: [], edges: [] };
  }

  const nodeMap = {
    receiver: new Map(
      getGraphNodes(graph, 'receiver').map((n) => [getNodeKey(n), n])
    ),
    processor: new Map(
      getGraphNodes(graph, 'processor').map((n) => [getNodeKey(n), n])
    ),
    exporter: new Map(
      getGraphNodes(graph, 'exporter').map((n) => [getNodeKey(n), n])
    ),
  };

  const flowNodes: CanvasFlowNode[] = [];
  const edges: Edge[] = [];
  const maxVertical = Math.max(
    1,
    receivers.length,
    processors.length,
    exporters.length
  );
  const centerY = (maxVertical * NODE_HEIGHT + (maxVertical - 1) * ROW_GAP) / 2;
  const stepX = NODE_WIDTH + COL_GAP;
  let colIndex = 0;

  const rCol = receivers.length > 0 ? colIndex++ : -1;
  const pCol = processors.length > 0 ? colIndex++ : -1;
  const eCol = exporters.length > 0 ? colIndex++ : -1;

  const stackY = (idx: number, count: number) => {
    const h = count * NODE_HEIGHT + Math.max(0, count - 1) * ROW_GAP;
    return centerY - h / 2 + idx * (NODE_HEIGHT + ROW_GAP);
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
      position: { x: col * stepX, y: stackY(0, count) - HEADER_OFFSET_Y },
      data: { label },
      selectable: false,
      draggable: false,
      focusable: false,
    });
  };

  if (receivers.length > 0)
    pushHeader('hdr:receivers', 'RECEIVERS', rCol, receivers.length);
  if (processors.length > 0)
    pushHeader('hdr:processors', 'PROCESSORS', pCol, processors.length);
  if (exporters.length > 0)
    pushHeader('hdr:exporters', 'EXPORTERS', eCol, exporters.length);

  const pushNodes = (
    kind: 'receiver' | 'processor' | 'exporter',
    keys: string[],
    col: number,
    hasIncoming: boolean,
    hasOutgoing: boolean
  ) => {
    keys.forEach((key, idx) => {
      const node = nodeMap[kind].get(key);
      const id = `${kind}:${key}`;
      flowNodes.push({
        id,
        type: 'builderNode',
        position: { x: col * stepX, y: stackY(idx, keys.length) },
        data: {
          nodeKey: key,
          kind,
          summaryLines: formatComposerNodeSummaryLines(node?.config),
          selected: selectedNode?.kind === kind && selectedNode.key === key,
          locked: node ? isManagedEgressNode(kind, node) : false,
          hasIncoming,
          hasOutgoing,
        },
        draggable: false,
      });
    });
  };

  pushNodes(
    'receiver',
    receivers,
    rCol,
    false,
    processors.length > 0 || exporters.length > 0
  );
  pushNodes(
    'processor',
    processors,
    pCol,
    receivers.length > 0 || processors.length > 1,
    processors.length > 1 || exporters.length > 0
  );
  pushNodes(
    'exporter',
    exporters,
    eCol,
    receivers.length > 0 || processors.length > 0,
    false
  );

  const sharedStyle = { stroke: EDGE_COLOR, strokeWidth: 1.5 };
  const sharedMarker = {
    type: MarkerType.ArrowClosed,
    color: EDGE_COLOR,
    width: 14,
    height: 14,
  };
  const makeCurve = (source: string, target: string): Edge => ({
    id: `${source}->${target}`,
    source,
    target,
    type: 'default',
    style: sharedStyle,
    markerEnd: sharedMarker,
  });

  if (processors.length > 0) {
    const firstProc = `processor:${processors[0]}`;
    receivers.forEach((r) => edges.push(makeCurve(`receiver:${r}`, firstProc)));
    for (let i = 0; i < processors.length - 1; i += 1) {
      edges.push({
        id: `processor:${processors[i]}->processor:${processors[i + 1]}`,
        source: `processor:${processors[i]}`,
        target: `processor:${processors[i + 1]}`,
        type: 'processorStep',
        style: sharedStyle,
        markerEnd: sharedMarker,
      });
    }
    const lastProc = `processor:${processors[processors.length - 1]}`;
    exporters.forEach((e) => edges.push(makeCurve(lastProc, `exporter:${e}`)));
  } else {
    receivers.forEach((r) =>
      exporters.forEach((e) =>
        edges.push(makeCurve(`receiver:${r}`, `exporter:${e}`))
      )
    );
  }

  return { nodes: flowNodes, edges };
}

function BuilderZoomControls({ onPreviewYaml }: { onPreviewYaml: () => void }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();
  const percent = Math.round(zoom * 100);

  return (
    <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
      <button
        type="button"
        onClick={onPreviewYaml}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1/95 px-2.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-sm transition-colors hover:border-primary/50 hover:bg-surface-2"
      >
        <Eye className="size-3.5 text-primary" aria-hidden="true" />
        <span>Preview YAML</span>
      </button>

      <div className="inline-flex items-center overflow-hidden rounded-md border border-border bg-surface-1/95 shadow-sm backdrop-blur-sm">
        <button
          type="button"
          onClick={() => void zoomOut({ duration: 150 })}
          aria-label="Zoom out"
          className="inline-flex size-8 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <Minus className="size-3.5" aria-hidden="true" />
        </button>
        <span className="min-w-12 border-x border-border px-2 text-center font-mono text-[11px] font-medium tabular-nums text-foreground">
          {percent}%
        </span>
        <button
          type="button"
          onClick={() => void zoomIn({ duration: 150 })}
          aria-label="Zoom in"
          className="inline-flex size-8 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <Plus className="size-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => void fitView({ ...FIT_VIEW_OPTS, duration: 200 })}
          aria-label="Fit canvas to view"
          title="Fit to view"
          className="inline-flex size-8 cursor-pointer items-center justify-center border-l border-border text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <Maximize2 className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function AutoFitOnChange({ fitKey }: { fitKey: string }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    let timer: number | undefined;
    const raf = window.requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        void fitView({ ...FIT_VIEW_OPTS, duration: 220 });
      }, 60);
    });
    return () => {
      window.cancelAnimationFrame(raf);
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [fitKey, fitView]);
  return null;
}

interface ConfigBuilderFlowCanvasProps {
  graph: FleetComposerGraph;
  activeSignal: FleetComposerSignal;
  selectedNode: FleetNodeRef | null;
  onSelectSignal: (_signal: FleetComposerSignal) => void;
  onEnsurePipeline: (_signal: FleetComposerSignal) => void;
  onSelectNode: (_ref: FleetNodeRef | null) => void;
  onOpenTemplates: () => void;
  onPreviewYaml: () => void;
}

export function ConfigBuilderFlowCanvas({
  graph,
  activeSignal,
  selectedNode,
  onSelectSignal,
  onEnsurePipeline,
  onSelectNode,
  onOpenTemplates,
  onPreviewYaml,
}: ConfigBuilderFlowCanvasProps) {
  const { nodes, edges } = useMemo(
    () => buildCanvasElements(graph, activeSignal, selectedNode),
    [activeSignal, graph, selectedNode]
  );

  const extensions = graph.extensions ?? [];
  const fitKey = `${activeSignal}:${nodes.map((n) => n.id).join(',')}`;

  return (
    <div className="relative flex h-full min-h-[420px] min-w-0 flex-1 flex-col overflow-hidden bg-background">
      {/* Top-left floating signal tabs */}
      <div
        role="tablist"
        aria-label="Pipeline signal"
        className="absolute left-3 top-3 z-10 inline-flex items-center gap-0.5 rounded-md border border-border bg-surface-1/95 p-0.5 shadow-sm backdrop-blur-sm"
      >
        {FLEET_COMPOSER_SIGNALS.map((sig) => {
          const active = activeSignal === sig;
          const count =
            getPipelineKeys(graph, sig, 'receiver').length +
            getPipelineKeys(graph, sig, 'processor').length +
            getPipelineKeys(graph, sig, 'exporter').length;
          return (
            <button
              key={sig}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectSignal(sig)}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active
                  ? 'bg-primary/15 text-primary ring-1 ring-primary/35'
                  : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground'
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  count > 0 ? SIGNAL_DOT_CLASS[sig] : 'bg-muted-foreground/40'
                }`}
                aria-hidden="true"
              />
              <span>{FLEET_SIGNAL_LABEL[sig]}</span>
              {count > 0 ? (
                <span className="font-mono text-[10px] tabular-nums opacity-75">
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {nodes.length === 0 ? (
        <div className="relative flex h-full min-h-[420px] flex-1 flex-col items-center justify-center bg-[radial-gradient(color-mix(in_oklab,var(--color-border)_55%,transparent)_1px,transparent_1px)] p-6 text-center [background-size:22px_22px]">
          <div className="absolute right-3 top-3 z-10">
            <button
              type="button"
              onClick={onPreviewYaml}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1/95 px-2.5 text-xs font-medium text-foreground shadow-sm hover:border-primary/50 hover:bg-surface-2"
            >
              <Eye className="size-3.5 text-primary" aria-hidden="true" />
              <span>Preview YAML</span>
            </button>
          </div>
          <div className="max-w-sm space-y-3 rounded-lg border border-dashed border-border bg-surface-1/85 p-6 backdrop-blur-sm">
            <p className="text-sm font-semibold text-foreground">
              No {FLEET_SIGNAL_LABEL[activeSignal]} pipeline yet
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Add a receiver from the Component Catalog on the left, or start
              faster from a curated Template bundle.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenTemplates}
                className="inline-flex h-8 cursor-pointer items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Bundle from Templates
              </button>
              <button
                type="button"
                onClick={() => onEnsurePipeline(activeSignal)}
                className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-surface-2"
              >
                Initialize {FLEET_SIGNAL_LABEL[activeSignal]}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="h-full min-h-[420px] w-full flex-1">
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
              fitViewOptions={FIT_VIEW_OPTS}
              minZoom={0.4}
              maxZoom={1.8}
              attributionPosition="bottom-right"
              onNodeClick={(_, node) => {
                if (node.type !== 'builderNode') {
                  return;
                }
                const colonIdx = node.id.indexOf(':');
                const kind = node.id.slice(0, colonIdx) as FleetNodeRef['kind'];
                const key = node.id.slice(colonIdx + 1);
                onSelectNode({ kind, key });
              }}
              onPaneClick={() => onSelectNode(null)}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={22}
                size={1.25}
                bgColor="var(--background)"
                color="var(--border)"
                patternClassName="opacity-60"
              />
              <AutoFitOnChange fitKey={fitKey} />
              <BuilderZoomControls onPreviewYaml={onPreviewYaml} />
            </ReactFlow>
          </ReactFlowProvider>
        </div>
      )}

      {/* Footer extensions strip */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-1/80 px-4 py-1.5 text-[11px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-1.5">
          <Puzzle className="size-3 text-violet-400" aria-hidden="true" />
          <span className="font-mono">Extensions:</span>
          {extensions.length > 0 ? (
            extensions.map((ext) => {
              const key = getNodeKey(ext);
              return (
                <span
                  key={key}
                  className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-foreground"
                >
                  {key}
                </span>
              );
            })
          ) : (
            <span className="font-mono text-muted-foreground/70">none</span>
          )}
        </div>
        <span className="font-mono text-[10px] text-muted-foreground/80">
          Edit extensions directly in Raw YAML mode
        </span>
      </div>
    </div>
  );
}
