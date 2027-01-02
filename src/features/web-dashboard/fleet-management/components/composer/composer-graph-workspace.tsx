'use client';

import { useMemo } from 'react';
import { Lock } from 'lucide-react';
import type { FleetComposerNodeKind } from '@/types/fleet-config';
import {
  FLEET_COMPOSER_KINDS,
  FLEET_GRAPH_LAYOUT,
} from '../../lib/fleet-composer-constants';
import { isManagedEgressNode } from '../../lib/fleet-composer-egress';
import {
  countGraphNodes,
  getGraphNodes,
  getNodeKey,
  getPipelineKeys,
  type FleetNodeRef,
} from '../../lib/fleet-composer-graph';
import { FLEET_COMPONENT_KIND_LABEL } from '../../lib/fleet-constants';
import { BoundNodeEditor } from './composer-bound-node-editor';
import { ComposerSignalBar } from './composer-signal-bar';
import type { ComposerWorkspaceProps } from './composer-workspace-types';

const { nodeWidth, nodeHeight, rowGap, columnGap, paddingX, headerHeight } =
  FLEET_GRAPH_LAYOUT;
const MAX_LABEL_CHARS = 22;

interface Point {
  x: number;
  y: number;
}

function columnX(kindIndex: number): number {
  return paddingX + kindIndex * (nodeWidth + columnGap);
}

function rowY(index: number): number {
  return headerHeight + index * (nodeHeight + rowGap);
}

function buildEdgePath(
  from: Point,
  to: Point,
  kindFrom: number,
  kindTo: number
) {
  if (kindFrom === kindTo) {
    const gutter = columnX(kindFrom) + nodeWidth + 14;
    return `M ${from.x} ${from.y} H ${gutter} V ${to.y} H ${to.x}`;
  }
  const mid = from.x + (to.x - from.x) / 2;
  return `M ${from.x} ${from.y} H ${mid} V ${to.y} H ${to.x}`;
}

export function ComposerGraphWorkspace(props: ComposerWorkspaceProps) {
  const { graph, activeSignal, selectedNode, onSelectNode } = props;

  const layout = useMemo(() => {
    const positions = new Map<string, { kindIndex: number; index: number }>();
    FLEET_COMPOSER_KINDS.forEach((kind, kindIndex) => {
      getGraphNodes(graph, kind).forEach((node, index) => {
        positions.set(`${kind}:${getNodeKey(node)}`, { kindIndex, index });
      });
    });
    const maxRows = Math.max(
      1,
      ...FLEET_COMPOSER_KINDS.map((kind) => getGraphNodes(graph, kind).length)
    );
    return { positions, maxRows };
  }, [graph]);

  const width =
    paddingX * 2 +
    FLEET_COMPOSER_KINDS.length * nodeWidth +
    (FLEET_COMPOSER_KINDS.length - 1) * columnGap;
  const height =
    headerHeight +
    layout.maxRows * (nodeHeight + rowGap) +
    FLEET_GRAPH_LAYOUT.paddingBottom;

  function anchor(
    kind: FleetComposerNodeKind,
    key: string,
    side: 'in' | 'out'
  ) {
    const slot = layout.positions.get(`${kind}:${key}`);
    if (!slot) {
      return null;
    }
    return {
      point: {
        x: columnX(slot.kindIndex) + (side === 'out' ? nodeWidth : 0),
        y: rowY(slot.index) + nodeHeight / 2,
      },
      kindIndex: slot.kindIndex,
    };
  }

  const edges: string[] = [];
  if (activeSignal) {
    const receivers = getPipelineKeys(graph, activeSignal, 'receiver');
    const processors = getPipelineKeys(graph, activeSignal, 'processor');
    const exporters = getPipelineKeys(graph, activeSignal, 'exporter');
    const link = (
      fromKind: FleetComposerNodeKind,
      fromKey: string,
      toKind: FleetComposerNodeKind,
      toKey: string
    ) => {
      const from = anchor(fromKind, fromKey, 'out');
      const to = anchor(toKind, toKey, 'in');
      if (from && to) {
        edges.push(
          buildEdgePath(from.point, to.point, from.kindIndex, to.kindIndex)
        );
      }
    };
    const firstTargets: Array<[FleetComposerNodeKind, string]> =
      processors.length > 0
        ? [['processor', processors[0]]]
        : exporters.map((key): [FleetComposerNodeKind, string] => [
            'exporter',
            key,
          ]);
    receivers.forEach((from) =>
      firstTargets.forEach(([kind, key]) => link('receiver', from, kind, key))
    );
    processors.forEach((key, index) => {
      if (index < processors.length - 1) {
        link('processor', key, 'processor', processors[index + 1]);
      }
    });
    if (processors.length > 0) {
      const last = processors[processors.length - 1];
      exporters.forEach((key) => link('processor', last, 'exporter', key));
    }
  }

  const selectedNodeData = selectedNode
    ? getGraphNodes(graph, selectedNode.kind).find(
        (node) => getNodeKey(node) === selectedNode.key
      )
    : undefined;

  function isIncluded(ref: FleetNodeRef): boolean {
    return activeSignal
      ? getPipelineKeys(graph, activeSignal, ref.kind).includes(ref.key)
      : false;
  }

  return (
    <div className="space-y-3">
      <ComposerSignalBar
        graph={graph}
        activeSignal={activeSignal}
        onSelect={props.onSelectSignal}
        onAdd={props.onAddSignal}
        onRemove={props.onRemoveSignal}
      />

      <div className="custom-scrollbar overflow-x-auto rounded-lg border border-border bg-background bg-[radial-gradient(color-mix(in_oklab,var(--color-border)_55%,transparent)_1px,transparent_1px)] [background-size:20px_20px]">
        {countGraphNodes(graph) === 0 ? (
          <div className="flex min-h-40 items-center justify-center p-6 text-center text-xs text-muted-foreground">
            Add components from the Catalog or load a Starter Template to build
            a pipeline.
          </div>
        ) : (
          <svg
            role="group"
            aria-label="Pipeline graph"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="block"
          >
            <defs>
              <marker
                id="composer-arrow"
                viewBox="0 0 8 8"
                refX="7"
                refY="4"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M0 0 L8 4 L0 8 z" className="fill-primary" />
              </marker>
            </defs>

            {FLEET_COMPOSER_KINDS.map((kind, kindIndex) => (
              <text
                key={kind}
                x={columnX(kindIndex)}
                y={16}
                className="fill-muted-foreground font-mono text-xs font-semibold uppercase"
              >
                {FLEET_COMPONENT_KIND_LABEL[kind]}s
              </text>
            ))}

            {edges.map((path, index) => (
              <path
                key={index}
                d={path}
                fill="none"
                strokeWidth={1.5}
                markerEnd="url(#composer-arrow)"
                className="stroke-primary"
              />
            ))}

            {FLEET_COMPOSER_KINDS.map((kind, kindIndex) =>
              getGraphNodes(graph, kind).map((node, index) => {
                const key = getNodeKey(node);
                const ref = { kind, key };
                const selected =
                  selectedNode?.kind === kind && selectedNode.key === key;
                const included = isIncluded(ref);
                const locked = isManagedEgressNode(kind, node);
                const label =
                  key.length > MAX_LABEL_CHARS
                    ? `${key.slice(0, MAX_LABEL_CHARS - 1)}…`
                    : key;
                return (
                  <g
                    key={`${kind}:${key}`}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected}
                    aria-label={`${FLEET_COMPONENT_KIND_LABEL[kind]} ${key}${locked ? ' (Egress Locked)' : ''}`}
                    transform={`translate(${columnX(kindIndex)} ${rowY(index)})`}
                    onClick={() => onSelectNode(selected ? null : ref)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onSelectNode(selected ? null : ref);
                      }
                    }}
                    className="cursor-pointer outline-none focus-visible:[&>rect]:stroke-ring"
                  >
                    <rect
                      width={nodeWidth}
                      height={nodeHeight}
                      rx={6}
                      strokeWidth={selected ? 2 : 1}
                      strokeDasharray={included ? undefined : '4 3'}
                      className={
                        selected
                          ? 'fill-surface-2 stroke-primary'
                          : locked
                            ? 'fill-surface-2 stroke-amber/50'
                            : included
                              ? 'fill-surface-2 stroke-border'
                              : 'fill-surface-1 stroke-border'
                      }
                    />
                    <text
                      x={12}
                      y={nodeHeight / 2 + 4}
                      className={`font-mono text-xs ${
                        included || selected
                          ? 'fill-foreground'
                          : 'fill-muted-foreground'
                      }`}
                    >
                      {label}
                    </text>
                    {locked ? (
                      <Lock
                        x={nodeWidth - 20}
                        y={nodeHeight / 2 - 6}
                        width={12}
                        height={12}
                        className="text-amber"
                        aria-hidden="true"
                      />
                    ) : null}
                  </g>
                );
              })
            )}
          </svg>
        )}
      </div>

      <p className="font-mono text-xs text-muted-foreground">
        Solid nodes are wired into the selected pipeline; dashed nodes are
        defined but unused.
      </p>

      {selectedNode && selectedNodeData ? (
        <BoundNodeEditor
          workspace={props}
          kind={selectedNode.kind}
          node={selectedNodeData}
        />
      ) : (
        <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
          Select a node to edit its configuration.
        </p>
      )}
    </div>
  );
}
