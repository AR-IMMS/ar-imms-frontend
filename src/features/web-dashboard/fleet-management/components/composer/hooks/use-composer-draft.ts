'use client';

import { useCallback, useState } from 'react';
import type {
  FleetCatalogComponent,
  FleetComposerGraph,
  FleetComposerSignal,
} from '@/types/fleet-config';
import { FLEET_COMPOSER_SIGNALS } from '../../../lib/fleet-composer-constants';
import {
  addGraphNode,
  addGraphPipeline,
  createEmptyComposerGraph,
  removeGraphNode,
  removeGraphPipeline,
  toggleNodeInPipeline,
  updateGraphNodeConfig,
  type FleetNodeRef,
} from '../../../lib/fleet-composer-graph';
import type { FleetPreservedRawBlocks } from '../../../lib/fleet-composer-yaml-sync';
import type { ComposerWorkspaceProps } from '../composer-workspace-types';

/** Owns the editable Composer graph + preserved raw blocks and exposes workspace handlers. */
export function useComposerDraft(
  catalog: FleetCatalogComponent[],
  initialGraph?: FleetComposerGraph,
  initialPreservedBlocks?: FleetPreservedRawBlocks
) {
  const [graph, setGraph] = useState<FleetComposerGraph>(
    () => initialGraph ?? createEmptyComposerGraph()
  );
  const [preservedBlocks, setPreservedBlocks] =
    useState<FleetPreservedRawBlocks>(() => initialPreservedBlocks ?? {});
  const [activeSignal, setActiveSignal] = useState<FleetComposerSignal | null>(
    () => initialGraph?.pipelines[0]?.signal ?? null
  );
  const [selectedNode, setSelectedNode] = useState<FleetNodeRef | null>(null);

  const addComponent = useCallback(
    (component: FleetCatalogComponent) => {
      const signal =
        activeSignal ??
        FLEET_COMPOSER_SIGNALS.find((item) =>
          (component.supported_signals ?? []).includes(item)
        ) ??
        null;
      let base = graph;
      if (signal) {
        base = addGraphPipeline(base, signal);
      }
      const result = addGraphNode(base, component, signal);
      if (!result) {
        return;
      }
      setGraph(result.graph);
      setActiveSignal(signal);
      setSelectedNode(result.ref);
    },
    [activeSignal, graph]
  );

  const replaceGraph = useCallback(
    (
      nextGraph: FleetComposerGraph,
      nextPreserved: FleetPreservedRawBlocks = {}
    ) => {
      setGraph(nextGraph);
      setPreservedBlocks(nextPreserved);
      setActiveSignal(
        (prev) =>
          (prev && nextGraph.pipelines.some((p) => p.signal === prev)
            ? prev
            : nextGraph.pipelines[0]?.signal) ?? null
      );
      setSelectedNode(null);
    },
    []
  );

  const applyYamlSync = useCallback(
    (nextGraph: FleetComposerGraph, nextPreserved: FleetPreservedRawBlocks) => {
      setGraph(nextGraph);
      setPreservedBlocks(nextPreserved);
      setActiveSignal((prev) =>
        prev && nextGraph.pipelines.some((p) => p.signal === prev)
          ? prev
          : (nextGraph.pipelines[0]?.signal ?? null)
      );
    },
    []
  );

  const clearPreservedBlocks = useCallback(() => {
    setPreservedBlocks({});
  }, []);

  const workspace: ComposerWorkspaceProps = {
    graph,
    catalog,
    activeSignal,
    selectedNode,
    onSelectSignal: setActiveSignal,
    onAddSignal: (signal) => {
      setGraph((current) => addGraphPipeline(current, signal));
      setActiveSignal(signal);
    },
    onRemoveSignal: (signal) => {
      const remaining = graph.pipelines.filter((p) => p.signal !== signal);
      setGraph(removeGraphPipeline(graph, signal));
      if (activeSignal === signal) {
        setActiveSignal(remaining[0]?.signal ?? null);
      }
    },
    onSelectNode: setSelectedNode,
    onConfigChange: (ref, config) =>
      setGraph((current) => updateGraphNodeConfig(current, ref, config)),
    onToggleWire: (signal, ref) =>
      setGraph((current) => toggleNodeInPipeline(current, signal, ref)),
    onRemoveNode: (ref) => {
      setGraph((current) => removeGraphNode(current, ref));
      setSelectedNode(null);
    },
  };

  return {
    graph,
    preservedBlocks,
    workspace,
    addComponent,
    replaceGraph,
    applyYamlSync,
    clearPreservedBlocks,
  };
}
