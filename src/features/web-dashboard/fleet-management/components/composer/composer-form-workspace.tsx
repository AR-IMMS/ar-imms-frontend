'use client';

import type { FleetComposerNodeKind } from '@/types/fleet-config';
import { FLEET_COMPOSER_KINDS } from '../../lib/fleet-composer-constants';
import {
  getGraphNodes,
  getNodeKey,
  getPipelineKeys,
} from '../../lib/fleet-composer-graph';
import { FLEET_COMPONENT_KIND_LABEL } from '../../lib/fleet-constants';
import { BoundNodeEditor } from './composer-bound-node-editor';
import { BooleanField } from './composer-field-primitives';
import { ComposerSignalBar } from './composer-signal-bar';
import type { ComposerWorkspaceProps } from './composer-workspace-types';

export function ComposerFormWorkspace(props: ComposerWorkspaceProps) {
  const { graph, activeSignal, selectedNode, onSelectNode, onToggleWire } =
    props;

  return (
    <div className="space-y-4">
      <ComposerSignalBar
        graph={graph}
        activeSignal={activeSignal}
        onSelect={props.onSelectSignal}
        onAdd={props.onAddSignal}
        onRemove={props.onRemoveSignal}
      />

      {activeSignal ? (
        <section
          aria-label="Pipeline wiring"
          className="space-y-3 rounded-lg border border-border bg-surface-1 p-3.5"
        >
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
            {activeSignal} pipeline wiring
          </h3>
          {FLEET_COMPOSER_KINDS.map((kind: FleetComposerNodeKind) => {
            const nodes = getGraphNodes(graph, kind);
            const wired = getPipelineKeys(graph, activeSignal, kind);
            return (
              <div key={kind} className="space-y-1.5">
                <div className="text-xs font-medium text-muted-foreground">
                  {FLEET_COMPONENT_KIND_LABEL[kind]}s
                </div>
                {nodes.length === 0 ? (
                  <p className="font-mono text-xs text-muted-foreground">
                    None defined.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {nodes.map((node) => {
                      const key = getNodeKey(node);
                      return (
                        <BooleanField
                          key={key}
                          label={key}
                          value={wired.includes(key)}
                          onChange={() =>
                            onToggleWire(activeSignal, { kind, key })
                          }
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
          Add a pipeline signal to start wiring components.
        </p>
      )}

      {FLEET_COMPOSER_KINDS.map((kind) => {
        const nodes = getGraphNodes(graph, kind);
        return (
          <section key={kind} className="space-y-2">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
              {FLEET_COMPONENT_KIND_LABEL[kind]}s ({nodes.length})
            </h3>
            {nodes.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                Add a {FLEET_COMPONENT_KIND_LABEL[kind].toLowerCase()} from the
                catalog.
              </p>
            ) : (
              nodes.map((node) => {
                const key = getNodeKey(node);
                const isOpen =
                  selectedNode?.kind === kind && selectedNode.key === key;
                return (
                  <details
                    key={key}
                    open={isOpen}
                    onToggle={(event) => {
                      const open = event.currentTarget.open;
                      if (open !== isOpen) {
                        onSelectNode(open ? { kind, key } : null);
                      }
                    }}
                    className="group rounded-lg border border-border bg-surface-1"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-2.5 font-mono text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span>{key}</span>
                      <span className="text-muted-foreground group-open:hidden">
                        Edit
                      </span>
                      <span className="hidden text-muted-foreground group-open:inline">
                        Collapse
                      </span>
                    </summary>
                    <div className="border-t border-border p-3">
                      <BoundNodeEditor
                        workspace={props}
                        kind={kind}
                        node={node}
                      />
                    </div>
                  </details>
                );
              })
            )}
          </section>
        );
      })}
    </div>
  );
}
