'use client';

import { Trash2 } from 'lucide-react';
import type {
  FleetCatalogComponent,
  FleetComposerNode,
  FleetComposerNodeKind,
  FleetComposerSignal,
} from '@/types/fleet-config';
import {
  FLEET_SECRET_ENV_HINT,
  FLEET_SIGNAL_LABEL,
} from '../../lib/fleet-composer-constants';
import { getNodeKey } from '../../lib/fleet-composer-graph';
import { findLiteralSecretPaths } from '../../lib/fleet-composer-secrets';
import { FleetComponentKindBadge } from '../shared/fleet-status-badge';
import { SchemaFields } from './composer-schema-fields';

export interface PipelineMembership {
  signal: FleetComposerSignal;
  included: boolean;
}

interface ComposerNodeEditorProps {
  kind: FleetComposerNodeKind;
  node: FleetComposerNode;
  component: FleetCatalogComponent | undefined;
  membership: PipelineMembership[];
  onConfigChange: (_config: Record<string, unknown>) => void;
  onToggleSignal: (_signal: FleetComposerSignal) => void;
  onRemove: () => void;
}

export function ComposerNodeEditor({
  kind,
  node,
  component,
  membership,
  onConfigChange,
  onToggleSignal,
  onRemove,
}: ComposerNodeEditorProps) {
  const secretPaths = findLiteralSecretPaths(node.config ?? {});
  const supported = component?.supported_signals ?? [];

  return (
    <div className="space-y-3 rounded-lg border border-border bg-surface-1 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <FleetComponentKindBadge kind={kind} />
            <span className="truncate font-mono text-sm font-semibold text-foreground">
              {getNodeKey(node)}
            </span>
          </div>
          {component?.description ? (
            <p className="text-xs text-muted-foreground">
              {component.description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${getNodeKey(node)}`}
          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-critical/50 hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
          <span>Remove</span>
        </button>
      </div>

      {membership.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs text-muted-foreground">
            Wired into
          </span>
          {membership.map(({ signal, included }) => {
            const compatible =
              supported.length === 0 || supported.includes(signal);
            return (
              <button
                key={signal}
                type="button"
                aria-pressed={included}
                disabled={!compatible}
                onClick={() => onToggleSignal(signal)}
                title={compatible ? undefined : 'Signal not supported'}
                className={`inline-flex h-7 cursor-pointer items-center rounded border px-2 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 ${
                  included
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {FLEET_SIGNAL_LABEL[signal]}
              </button>
            );
          })}
        </div>
      ) : null}

      {secretPaths.length > 0 ? (
        <p
          role="status"
          className="rounded-md border border-amber/40 bg-amber/10 px-2.5 py-1.5 text-xs text-amber"
        >
          Literal secret in{' '}
          <span className="font-mono">{secretPaths.join(', ')}</span> — use{' '}
          <span className="font-mono">{FLEET_SECRET_ENV_HINT}</span>.
        </p>
      ) : null}

      {component ? (
        <SchemaFields
          schema={component.json_schema}
          value={node.config ?? {}}
          onChange={onConfigChange}
        />
      ) : (
        <p className="font-mono text-xs text-muted-foreground">
          Component schema unavailable.
        </p>
      )}
    </div>
  );
}
