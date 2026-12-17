'use client';

import { useState } from 'react';
import { CheckCircle2, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { useFleetRevisionListQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { useCheckFleetCompatibilityMutation } from '@/hooks/fleet/use-fleet-inventory-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetCompatibilityCheckResult } from '@/types/fleet-inventory';
import { FLEET_REVISION_PICKER_LIMIT } from '../../lib/fleet-ui-constants';
import { formatComponentRef } from '../../lib/fleet-utils';

interface AgentCompatibilityCardProps {
  agentId: string;
  fixedRevisionId?: string;
  embedded?: boolean;
  hideResultCard?: boolean;
  onResultChange?: (_result: FleetCompatibilityCheckResult | null) => void;
}

/**
 * Concise compatibility pill intended for DetailSection header rightSlot.
 */
export function AgentCompatibilityHeaderBadge({
  result,
}: {
  result: FleetCompatibilityCheckResult | null;
}) {
  if (!result) {
    return null;
  }

  const missingEnvCount = result.missing_env_vars?.length ?? 0;
  const tooltip = [
    result.reason,
    result.missing.length > 0
      ? `Missing components: ${result.missing.map(formatComponentRef).join(', ')}`
      : null,
    missingEnvCount > 0
      ? `Missing env vars: ${result.missing_env_vars!.join(', ')}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  if (result.compatible) {
    return (
      <span
        title={
          tooltip || 'All required components are available on this agent.'
        }
        className="inline-flex items-center gap-1 rounded border border-neon-green/35 bg-neon-green/10 px-2 py-0.5 font-mono text-xs font-medium text-neon-green"
      >
        <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
        <span>Compatible</span>
      </span>
    );
  }

  return (
    <span
      title={tooltip || 'Missing required components.'}
      className="inline-flex items-center gap-1 rounded border border-critical/40 bg-critical/10 px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-critical"
    >
      <XCircle className="size-3.5 shrink-0" aria-hidden="true" />
      <span>
        {result.missing.length > 0
          ? `Incompatible · ${result.missing.length} missing`
          : missingEnvCount > 0
            ? `Missing ${missingEnvCount} env`
            : 'Incompatible'}
      </span>
    </span>
  );
}

export function AgentCompatibilityCard({
  agentId,
  fixedRevisionId,
  embedded = false,
  hideResultCard = false,
  onResultChange,
}: AgentCompatibilityCardProps) {
  const [selectedRevisionId, setSelectedRevisionId] = useState('');
  const revisionsQuery = useFleetRevisionListQuery(
    { limit: FLEET_REVISION_PICKER_LIMIT },
    !fixedRevisionId
  );
  const checkCompatibility = useCheckFleetCompatibilityMutation();

  const revisions = revisionsQuery.data?.data ?? [];
  const effectiveRevisionId =
    fixedRevisionId ?? (selectedRevisionId || revisions[0]?.revision_id || '');

  function handleCheck() {
    if (!effectiveRevisionId) {
      return;
    }
    checkCompatibility.mutate(
      {
        agentId,
        payload: { revision_id: effectiveRevisionId },
      },
      {
        onSuccess: (res) => {
          onResultChange?.(res.data);
        },
        onError: () => {
          onResultChange?.(null);
        },
      }
    );
  }

  const result = checkCompatibility.data?.data;
  const errorText = checkCompatibility.isError
    ? isApiError(checkCompatibility.error)
      ? checkCompatibility.error.message
      : 'Compatibility check failed.'
    : null;

  const checkButton = (
    <button
      type="button"
      onClick={handleCheck}
      disabled={!effectiveRevisionId || checkCompatibility.isPending}
      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
        embedded ? 'h-9' : 'h-8'
      }`}
    >
      {checkCompatibility.isPending ? 'Checking…' : 'Check Compatibility'}
    </button>
  );

  return (
    <div
      className={
        embedded
          ? 'space-y-3 p-3.5'
          : 'space-y-3 rounded-lg border border-border bg-background p-3.5'
      }
    >
      {!embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <ShieldCheck
              className="size-3.5 text-primary"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span>Compatibility Check</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AgentCompatibilityHeaderBadge result={result ?? null} />
            {checkButton}
          </div>
        </div>
      ) : null}

      {!fixedRevisionId ? (
        <div className={embedded ? 'flex flex-wrap items-center gap-2' : ''}>
          <select
            aria-label="Select revision for compatibility check"
            value={effectiveRevisionId}
            onChange={(event) => {
              setSelectedRevisionId(event.target.value);
              checkCompatibility.reset();
              onResultChange?.(null);
            }}
            disabled={revisionsQuery.isLoading}
            className="h-9 min-w-0 flex-1 cursor-pointer rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {revisionsQuery.isLoading ? (
              <option value="">Loading validated revisions…</option>
            ) : revisions.length === 0 ? (
              <option value="">No validated revisions available</option>
            ) : (
              revisions.map((rev) => (
                <option key={rev.revision_id} value={rev.revision_id}>
                  {rev.revision_id.slice(0, 8)}… · {rev.sha256.slice(0, 10)} (
                  {rev.required_components.length} components)
                </option>
              ))
            )}
          </select>
          {embedded ? checkButton : null}
        </div>
      ) : embedded ? (
        <div className="flex justify-end">{checkButton}</div>
      ) : null}

      {errorText ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
        >
          <ShieldAlert
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>{errorText}</span>
        </div>
      ) : null}

      {result && !result.compatible && !hideResultCard ? (
        <div
          role="region"
          aria-label="Missing compatibility components"
          className="space-y-2 rounded-md border border-critical/35 bg-critical/10 p-3 text-xs text-foreground"
        >
          {result.reason ? (
            <p className="text-muted-foreground">{result.reason}</p>
          ) : null}
          {result.missing.length > 0 ? (
            <div className="space-y-1.5">
              <div className="font-mono text-xs font-semibold text-critical">
                Missing Components ({result.missing.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {result.missing.map((item) => {
                  const label = formatComponentRef(item);
                  return (
                    <span
                      key={label}
                      className="rounded border border-critical/40 bg-background px-2 py-0.5 font-mono text-xs text-critical"
                    >
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}
          {result.missing_env_vars && result.missing_env_vars.length > 0 ? (
            <div className="space-y-1.5">
              <div className="font-mono text-xs font-semibold text-critical">
                Missing Environment Variables ({result.missing_env_vars.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {result.missing_env_vars.map((envKey) => (
                  <span
                    key={envKey}
                    className="rounded border border-critical/40 bg-background px-2 py-0.5 font-mono text-xs text-critical"
                  >
                    agentctl env set {envKey}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
