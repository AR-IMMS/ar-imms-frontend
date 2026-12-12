'use client';

import type {
  FleetComposerNode,
  FleetComposerNodeKind,
} from '@/types/fleet-config';
import { getPipelineKeys, getNodeKey } from '../../lib/fleet-composer-graph';
import { ComposerNodeEditor } from './composer-node-editor';
import type { ComposerWorkspaceProps } from './composer-workspace-types';

interface BoundNodeEditorProps {
  workspace: ComposerWorkspaceProps;
  kind: FleetComposerNodeKind;
  node: FleetComposerNode;
}

/** Binds a graph node to its catalog schema and pipeline wiring state. */
export function BoundNodeEditor({
  workspace,
  kind,
  node,
}: BoundNodeEditorProps) {
  const { graph, catalog } = workspace;
  const key = getNodeKey(node);
  const ref = { kind, key };
  const component = catalog.find(
    (item) => item.kind === kind && item.type === node.type
  );

  return (
    <ComposerNodeEditor
      kind={kind}
      node={node}
      component={component}
      membership={graph.pipelines.map((pipeline) => ({
        signal: pipeline.signal,
        included: getPipelineKeys(graph, pipeline.signal, kind).includes(key),
      }))}
      onConfigChange={(config) => workspace.onConfigChange(ref, config)}
      onToggleSignal={(signal) => workspace.onToggleWire(signal, ref)}
      onRemove={() => workspace.onRemoveNode(ref)}
    />
  );
}
