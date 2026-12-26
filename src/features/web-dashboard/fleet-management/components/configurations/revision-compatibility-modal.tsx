'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, ShieldCheck, X } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useFleetAgentListQuery,
  useFleetAgentQuery,
} from '@/hooks/fleet/use-fleet-inventory-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { fleetInventoryService } from '@/services/fleet-inventory/fleet-inventory-service';
import type {
  FleetConfigurationPlatform,
  FleetRevision,
} from '@/types/fleet-config';
import type {
  FleetAgent,
  FleetCompatibilityCheckResult,
} from '@/types/fleet-inventory';
import { FLEET_OS_LABEL } from '../../lib/fleet-constants';
import { FLEET_SEARCH_DEBOUNCE_MS } from '../../lib/fleet-ui-constants';
import { formatComponentRef } from '../../lib/fleet-utils';
import { AgentCompatibilityHeaderBadge } from '../agent-detail/agent-compatibility-card';
import { isFleetUuid } from '../shared/fleet-actor-identity';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetTrustStatusBadge } from '../shared/fleet-status-badge';

const COMPAT_AGENT_LIST_LIMIT = 50;

type CheckRowState =
  | { status: 'pending' }
  | { status: 'done'; result: FleetCompatibilityCheckResult }
  | { status: 'error'; error: string };

interface RevisionCompatibilityModalProps {
  revision: Pick<FleetRevision, 'revision_id' | 'required_components'>;
  platformFilter?: FleetConfigurationPlatform;
  onClose: () => void;
}

export function RevisionCompatibilityModal({
  revision,
  platformFilter,
  onClose,
}: RevisionCompatibilityModalProps) {
  const [searchValue, setSearchValue] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [checks, setChecks] = useState<Record<string, CheckRowState>>({});

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(searchValue.trim()),
      FLEET_SEARCH_DEBOUNCE_MS
    );
    return () => window.clearTimeout(timer);
  }, [searchValue]);

  const agentsQuery = useFleetAgentListQuery(
    {
      limit: COMPAT_AGENT_LIST_LIMIT,
      ...(platformFilter
        ? { os: platformFilter, trust_status: 'ACTIVE' as const }
        : {}),
    },
    true
  );
  const agents = useMemo(
    () => agentsQuery.data?.data ?? [],
    [agentsQuery.data?.data]
  );

  const exactAgentId = isFleetUuid(debouncedSearch) ? debouncedSearch : '';
  const hasExactInList =
    Boolean(exactAgentId) &&
    agents.some(
      (agent) => agent.agent_id.toLowerCase() === exactAgentId.toLowerCase()
    );
  const exactAgentQuery = useFleetAgentQuery(
    exactAgentId,
    Boolean(exactAgentId) && !hasExactInList
  );

  const excludedExactReason = useMemo(() => {
    if (!platformFilter || !exactAgentQuery.data?.data || hasExactInList) {
      return null;
    }
    const candidate = exactAgentQuery.data.data;
    if (candidate.trust_status !== 'ACTIVE') {
      return `Agent ${candidate.agent_id.slice(0, 8)} is excluded because its trust status is ${candidate.trust_status}.`;
    }
    if (candidate.os?.toLowerCase() !== platformFilter) {
      return `Agent ${candidate.agent_id.slice(0, 8)} is excluded because its OS (${candidate.os ?? 'unknown'}) does not match ${FLEET_OS_LABEL[platformFilter]}.`;
    }
    return null;
  }, [exactAgentQuery.data?.data, hasExactInList, platformFilter]);

  const visibleAgents: FleetAgent[] = useMemo(() => {
    const term = debouncedSearch.toLowerCase();
    const listMatches = term
      ? agents.filter(
          (agent) =>
            agent.agent_id.toLowerCase().includes(term) ||
            (agent.node?.name ?? '').toLowerCase().includes(term)
        )
      : agents;

    if (exactAgentQuery.data?.data && !hasExactInList && !excludedExactReason) {
      return [exactAgentQuery.data.data, ...listMatches];
    }
    return listMatches;
  }, [
    agents,
    debouncedSearch,
    exactAgentQuery.data?.data,
    excludedExactReason,
    hasExactInList,
  ]);

  async function handleCheckAgent(agentId: string) {
    setChecks((prev) => ({ ...prev, [agentId]: { status: 'pending' } }));
    try {
      const response = await fleetInventoryService.checkAgentCompatibility(
        agentId,
        { revision_id: revision.revision_id }
      );
      setChecks((prev) => ({
        ...prev,
        [agentId]: { status: 'done', result: response.data },
      }));
    } catch (error) {
      setChecks((prev) => ({
        ...prev,
        [agentId]: {
          status: 'error',
          error: isApiError(error)
            ? error.message
            : 'Compatibility check failed.',
        },
      }));
    }
  }

  return (
    <ModalLayout
      title="Check Agent Compatibility"
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      <div className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Revision{' '}
            <span className="font-mono font-semibold text-foreground">
              {revision.revision_id.slice(0, 8)}…
            </span>{' '}
            ·{' '}
            <span className="font-mono tabular-nums">
              {revision.required_components.length}
            </span>{' '}
            required components
          </span>
          {platformFilter ? (
            <span className="inline-flex items-center rounded border border-primary/35 bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-medium text-primary">
              Filtered: {FLEET_OS_LABEL[platformFilter]} · Active agents only
            </span>
          ) : null}
        </div>

        {excludedExactReason ? (
          <p
            role="note"
            className="rounded-md border border-amber/35 bg-amber/10 px-3 py-2 text-xs text-amber"
          >
            {excludedExactReason}
          </p>
        ) : null}

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search agents by ID"
            placeholder="Search agent by Agent ID (UUID) or node name…"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background pr-8 pl-9 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {searchValue ? (
            <button
              type="button"
              onClick={() => {
                setSearchValue('');
                setDebouncedSearch('');
              }}
              aria-label="Clear agent search"
              className="absolute top-1/2 right-2 inline-flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-background">
          {agentsQuery.isError ? (
            <FleetErrorState
              error={agentsQuery.error}
              fallbackMessage="Unable to load registered agents."
              onRetry={() => void agentsQuery.refetch()}
              isRetrying={agentsQuery.isFetching}
            />
          ) : agentsQuery.isLoading ? (
            <div className="p-3.5">
              <FleetTableSkeleton rows={4} />
            </div>
          ) : visibleAgents.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-muted-foreground">
              {exactAgentQuery.isLoading
                ? 'Searching for agent…'
                : 'No agents match the search filter.'}
            </div>
          ) : (
            <ul className="custom-scrollbar max-h-[55vh] divide-y divide-border overflow-y-auto text-xs">
              {visibleAgents.map((agent) => {
                const rowState = checks[agent.agent_id];
                return (
                  <li key={agent.agent_id} className="space-y-2 px-4 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-4">
                          <FleetTrustStatusBadge
                            trustStatus={agent.trust_status}
                          />
                          <div>
                            <span className="truncate font-mono font-semibold text-foreground">
                              {agent.node?.name || 'Unbound agent'}
                            </span>
                            <CopyableUserId value={agent.agent_id} size="xs" />
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {!rowState ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleCheckAgent(agent.agent_id)
                            }
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <ShieldCheck
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                            <span>Check</span>
                          </button>
                        ) : rowState.status === 'pending' ? (
                          <button
                            type="button"
                            disabled
                            className="inline-flex h-8 cursor-wait items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-muted-foreground"
                          >
                            <Loader2
                              className="size-3.5 animate-spin"
                              aria-hidden="true"
                            />
                            <span>Checking…</span>
                          </button>
                        ) : rowState.status === 'done' ? (
                          <AgentCompatibilityHeaderBadge
                            result={rowState.result}
                          />
                        ) : (
                          <button
                            type="button"
                            title={rowState.error}
                            onClick={() =>
                              void handleCheckAgent(agent.agent_id)
                            }
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-critical/40 bg-critical/10 px-3 text-xs font-medium text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span>Retry</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {rowState?.status === 'done' &&
                    (!rowState.result.compatible ||
                      rowState.result.missing.length > 0 ||
                      (rowState.result.missing_env_vars?.length ?? 0) > 0) ? (
                      <div className="space-y-1.5 rounded-md border border-amber/35 bg-amber/10 px-3 py-2">
                        {rowState.result.missing.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium text-amber">
                              Missing components:
                            </span>
                            {rowState.result.missing.map((comp) => {
                              const label = formatComponentRef(comp);
                              return (
                                <code
                                  key={label}
                                  className="rounded border border-amber/35 bg-background px-1.5 py-0.5 font-mono text-foreground"
                                >
                                  {label}
                                </code>
                              );
                            })}
                          </div>
                        ) : null}
                        {rowState.result.missing_env_vars &&
                        rowState.result.missing_env_vars.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium text-critical">
                              Missing env keys:
                            </span>
                            {rowState.result.missing_env_vars.map((envVar) => (
                              <code
                                key={envVar}
                                className="rounded border border-critical/35 bg-background px-1.5 py-0.5 font-mono text-critical"
                              >
                                {`\${env:${envVar}}`}
                              </code>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </ModalLayout>
  );
}
