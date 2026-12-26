'use client';

import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Info,
  Lock,
  Trash2,
} from 'lucide-react';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  FleetCatalogComponent,
  FleetComposerGraph,
  FleetComposerSignal,
  FleetConfigurationPlatform,
} from '@/types/fleet-config';
import {
  FLEET_COMPOSER_SIGNALS,
  FLEET_SECRET_ENV_HINT,
  FLEET_SIGNAL_LABEL,
} from '../../lib/fleet-composer-constants';
import {
  isManagedEgressNode,
  MANAGED_EGRESS_LOCKED_FIELDS,
} from '../../lib/fleet-composer-egress';
import {
  getGraphNodes,
  getNodeKey,
  getPipelineKeys,
  type FleetNodeRef,
} from '../../lib/fleet-composer-graph';
import type { PlatformCompatibilityResult } from '../../lib/fleet-config-builder-utils';
import { findLiteralSecretPaths } from '../../lib/fleet-composer-secrets';
import { SchemaFields } from '../composer/composer-schema-fields';

interface PreSaveChecksSectionProps {
  platform: FleetConfigurationPlatform;
  platformCheck: PlatformCompatibilityResult;
  isValidated: boolean;
  lastValidateSucceeded: boolean | null;
  diagnostics: readonly string[];
  validationError: unknown;
  envVars: readonly string[];
  secretWarningCount: number;
}

export function ConfigBuilderPreSaveChecks({
  platform,
  platformCheck,
  isValidated,
  lastValidateSucceeded,
  diagnostics,
  validationError,
  envVars,
  secretWarningCount,
}: PreSaveChecksSectionProps) {
  const osLabel = platform === 'windows' ? 'Windows' : 'Linux';
  const validationFailed =
    lastValidateSucceeded === false || Boolean(validationError);

  return (
    <section
      aria-label="Pre-save Checks"
      className="space-y-2.5 border-t border-border bg-surface-1 p-3.5"
    >
      <h3 className="text-xs font-semibold tracking-tight text-foreground">
        Pre-save Checks
      </h3>

      <div className="space-y-2 text-xs">
        {/* Check 1: SecretGuard & OTel Schema */}
        {isValidated ? (
          <div className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 text-emerald-300 light:text-emerald-800">
            <CheckCircle2
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium">
              SecretGuard &amp; OTel schema valid
            </span>
          </div>
        ) : validationFailed ? (
          <div
            role="alert"
            className="space-y-1.5 rounded-md border border-critical/40 bg-critical/10 px-2.5 py-2 text-critical"
          >
            <div className="flex items-start gap-2 font-semibold">
              <AlertTriangle
                className="mt-0.5 size-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>SecretGuard / OTel validation failed</span>
            </div>
            {validationError ? (
              <p className="break-words pl-5 text-[11px] text-foreground">
                {isApiError(validationError)
                  ? validationError.message
                  : 'Validation request failed.'}
              </p>
            ) : null}
            {diagnostics.length > 0 ? (
              <ul className="space-y-1 pl-5 font-mono text-[11px] text-foreground">
                {diagnostics.slice(0, 4).map((msg, idx) => (
                  <li
                    key={`${idx}-${msg.slice(0, 20)}`}
                    className="break-words"
                  >
                    • {msg}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <div className="flex items-start gap-2 rounded-md border border-border bg-background px-2.5 py-2 text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>
              Not validated yet — click <strong>Validate</strong> to check
              SecretGuard &amp; OTel schema.
              {secretWarningCount > 0
                ? ` (${secretWarningCount} possible secret finding${secretWarningCount === 1 ? '' : 's'})`
                : ''}
            </span>
          </div>
        )}

        {/* Check 2: Platform compatibility */}
        {platformCheck.compatible ? (
          <div className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 text-emerald-300 light:text-emerald-800">
            <CheckCircle2
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium">
              {platformCheck.checkedCount === 0
                ? `Target platform: ${osLabel}`
                : `All ${platformCheck.checkedCount} components compatible with ${osLabel}`}
            </span>
          </div>
        ) : (
          <div
            role="alert"
            className="space-y-1.5 rounded-md border border-critical/40 bg-critical/10 px-2.5 py-2 text-critical"
          >
            <div className="flex items-start gap-2 font-semibold">
              <AlertTriangle
                className="mt-0.5 size-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                {platformCheck.incompatible.length} component
                {platformCheck.incompatible.length === 1 ? '' : 's'}{' '}
                incompatible with {osLabel}
              </span>
            </div>
            <ul className="space-y-0.5 pl-5 font-mono text-[11px] text-foreground">
              {platformCheck.incompatible.map((issue) => (
                <li key={`${issue.kind}:${issue.type}`}>
                  • {issue.type} requires {issue.supportedPlatforms.join(' / ')}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Check 3: Required env vars */}
        {envVars.length > 0 ? (
          <div className="flex items-start gap-2 rounded-md border border-amber/35 bg-amber/10 px-2.5 py-2 text-amber">
            <AlertTriangle
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="min-w-0 break-words leading-relaxed">
              <strong className="font-semibold">Required env vars:</strong>{' '}
              <span className="font-mono text-[11px] text-foreground/90">
                {envVars.join(', ')}
              </span>
            </span>
          </div>
        ) : (
          <div className="rounded-md border border-border bg-background px-2.5 py-2 font-mono text-[11px] text-muted-foreground">
            No runtime env vars referenced.
          </div>
        )}
      </div>
    </section>
  );
}

interface ConfigBuilderInspectorPanelProps {
  graph: FleetComposerGraph;
  catalog: FleetCatalogComponent[];
  activeSignal: FleetComposerSignal;
  activePipelineId: string | null;
  selectedNode: FleetNodeRef | null;
  platform: FleetConfigurationPlatform;
  platformCheck: PlatformCompatibilityResult;
  isValidated: boolean;
  lastValidateSucceeded: boolean | null;
  diagnostics: readonly string[];
  validationError: unknown;
  envVars: readonly string[];
  secretWarningCount: number;
  onConfigChange: (
    _ref: FleetNodeRef,
    _config: Record<string, unknown>
  ) => void;
  onToggleWire: (
    _signal: FleetComposerSignal,
    _ref: FleetNodeRef,
    _pipelineId?: string | null
  ) => void;
  onMoveProcessor: (
    _signal: FleetComposerSignal,
    _key: string,
    _direction: 'up' | 'down',
    _pipelineId?: string | null
  ) => void;
  onRemoveNode: (_ref: FleetNodeRef) => void;
}

export function ConfigBuilderInspectorPanel({
  graph,
  catalog,
  activeSignal,
  activePipelineId,
  selectedNode,
  platform,
  platformCheck,
  isValidated,
  lastValidateSucceeded,
  diagnostics,
  validationError,
  envVars,
  secretWarningCount,
  onConfigChange,
  onToggleWire,
  onMoveProcessor,
  onRemoveNode,
}: ConfigBuilderInspectorPanelProps) {
  const nodeData = selectedNode
    ? getGraphNodes(graph, selectedNode.kind).find(
        (item) => getNodeKey(item) === selectedNode.key
      )
    : undefined;
  const catalogComponent =
    selectedNode && nodeData
      ? catalog.find(
          (item) =>
            item.kind === selectedNode.kind && item.type === nodeData.type
        )
      : undefined;

  const egressLocked =
    selectedNode && nodeData
      ? isManagedEgressNode(selectedNode.kind, nodeData)
      : false;
  const supportedSignals = catalogComponent?.supported_signals ?? [];
  const secretPaths = nodeData
    ? findLiteralSecretPaths(nodeData.config ?? {})
    : [];

  const processorKeys =
    selectedNode?.kind === 'processor'
      ? getPipelineKeys(graph, activeSignal, 'processor', activePipelineId)
      : [];
  const processorIndex = selectedNode
    ? processorKeys.indexOf(selectedNode.key)
    : -1;
  const activePipelineLabel =
    activePipelineId ?? FLEET_SIGNAL_LABEL[activeSignal];

  return (
    <aside className="flex h-full min-h-0 w-full shrink-0 flex-col border-t border-border bg-surface-1 lg:w-[344px] lg:border-l lg:border-t-0">
      <div className="shrink-0 border-b border-border px-3.5 py-2.5">
        <h2 className="text-xs font-semibold tracking-tight text-foreground">
          Inspector &amp; Checks
        </h2>
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-3.5">
        {selectedNode && nodeData ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate font-mono text-xs font-semibold text-foreground">
                    {selectedNode.kind} / {selectedNode.key}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    Selected component
                  </span>
                  {egressLocked ? (
                    <span className="inline-flex items-center gap-1 rounded border border-amber/35 bg-amber/10 px-1.5 py-0.5 font-mono text-[10px] text-amber">
                      <Lock className="size-2.5" aria-hidden="true" />
                      Managed egress
                    </span>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                disabled={egressLocked}
                onClick={() => onRemoveNode(selectedNode)}
                title={
                  egressLocked
                    ? 'Managed otlp_http egress cannot be removed in Visual Builder.'
                    : `Remove ${selectedNode.key}`
                }
                aria-label={`Remove ${selectedNode.key}`}
                className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:border-critical/50 hover:text-critical disabled:cursor-not-allowed disabled:opacity-40"
              >
                {egressLocked ? (
                  <Lock className="size-3.5" aria-hidden="true" />
                ) : (
                  <Trash2 className="size-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Signal pipeline membership */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Pipelines:
              </span>
              {FLEET_COMPOSER_SIGNALS.map((sig) => {
                const included = getPipelineKeys(
                  graph,
                  sig,
                  selectedNode.kind,
                  sig === activeSignal ? activePipelineId : null
                ).includes(selectedNode.key);
                const compatible =
                  supportedSignals.length === 0 ||
                  supportedSignals.includes(sig);
                const preventUnwire = egressLocked && included;
                return (
                  <button
                    key={sig}
                    type="button"
                    aria-pressed={included}
                    disabled={!compatible || preventUnwire}
                    onClick={() =>
                      onToggleWire(
                        sig,
                        selectedNode,
                        sig === activeSignal ? activePipelineId : null
                      )
                    }
                    className={`inline-flex h-6 cursor-pointer items-center rounded border px-2 font-mono text-[10px] transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                      included
                        ? 'border-primary/45 bg-primary/15 text-primary'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {FLEET_SIGNAL_LABEL[sig]}
                  </button>
                );
              })}
            </div>

            {/* Processor chain reorder */}
            {selectedNode.kind === 'processor' && processorIndex >= 0 ? (
              <div className="flex items-center justify-between rounded-md border border-border bg-background px-2.5 py-1.5">
                <span className="font-mono text-[11px] text-muted-foreground">
                  {activePipelineLabel} order:{' '}
                  <strong className="text-foreground">
                    #{processorIndex + 1} / {processorKeys.length}
                  </strong>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={processorIndex === 0}
                    onClick={() =>
                      onMoveProcessor(
                        activeSignal,
                        selectedNode.key,
                        'up',
                        activePipelineId
                      )
                    }
                    aria-label="Move processor earlier"
                    className="inline-flex size-6 cursor-pointer items-center justify-center rounded border border-border bg-surface-1 text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowUp className="size-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={processorIndex === processorKeys.length - 1}
                    onClick={() =>
                      onMoveProcessor(
                        activeSignal,
                        selectedNode.key,
                        'down',
                        activePipelineId
                      )
                    }
                    aria-label="Move processor later"
                    className="inline-flex size-6 cursor-pointer items-center justify-center rounded border border-border bg-surface-1 text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowDown className="size-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}

            {secretPaths.length > 0 ? (
              <p
                role="status"
                className="rounded-md border border-amber/40 bg-amber/10 px-2.5 py-1.5 text-[11px] text-amber"
              >
                Literal secret in{' '}
                <span className="font-mono">{secretPaths.join(', ')}</span> —
                use <span className="font-mono">{FLEET_SECRET_ENV_HINT}</span>.
              </p>
            ) : null}

            {catalogComponent ? (
              <SchemaFields
                schema={catalogComponent.json_schema}
                value={nodeData.config ?? {}}
                lockedKeys={
                  egressLocked ? MANAGED_EGRESS_LOCKED_FIELDS : undefined
                }
                onChange={(next) => onConfigChange(selectedNode, next)}
              />
            ) : (
              <p className="rounded-md border border-dashed border-border p-3 font-mono text-xs text-muted-foreground">
                Schema unavailable for {nodeData.type}. Edit in Raw YAML if
                needed.
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-background/50 p-4 text-center text-xs leading-relaxed text-muted-foreground">
            Select a component node on the canvas to inspect and configure its
            parameters.
          </div>
        )}
      </div>

      <ConfigBuilderPreSaveChecks
        platform={platform}
        platformCheck={platformCheck}
        isValidated={isValidated}
        lastValidateSucceeded={lastValidateSucceeded}
        diagnostics={diagnostics}
        validationError={validationError}
        envVars={envVars}
        secretWarningCount={Math.max(secretWarningCount, secretPaths.length)}
      />
    </aside>
  );
}
