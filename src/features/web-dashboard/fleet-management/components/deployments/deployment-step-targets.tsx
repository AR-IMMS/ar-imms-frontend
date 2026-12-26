'use client';

import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useInfiniteFleetAgentListQuery } from '@/hooks/fleet/use-fleet-inventory-queries';
import type { FleetConfigurationPlatform } from '@/types/fleet-config';
import type {
  FleetAgent,
  FleetAgentTrustFilter,
} from '@/types/fleet-inventory';
import {
  FLEET_DEPLOYMENT_MAX_TARGETS,
  FLEET_INVENTORY_MAX_PAGE_LIMIT,
  FLEET_OS_LABEL,
} from '../../lib/fleet-constants';
import { DeploymentTargetPickerTable } from './deployment-target-picker-table';

interface DeploymentStepTargetsProps {
  selectedAgentIds: string[];
  platformFilter?: FleetConfigurationPlatform;
  onChangeSelectedIds: (_nextIds: string[]) => void;
}

type TargetTrustFilter = FleetAgentTrustFilter | 'ALL';

export function DeploymentStepTargets({
  selectedAgentIds,
  platformFilter,
  onChangeSelectedIds,
}: DeploymentStepTargetsProps) {
  const [search, setSearch] = useState('');
  const [trustFilter, setTrustFilter] = useState<TargetTrustFilter>('ACTIVE');

  const effectiveTrustFilter: TargetTrustFilter = platformFilter
    ? 'ACTIVE'
    : trustFilter;

  const agentsQuery = useInfiniteFleetAgentListQuery({
    limit: FLEET_INVENTORY_MAX_PAGE_LIMIT,
    ...(effectiveTrustFilter !== 'ALL'
      ? { trust_status: effectiveTrustFilter }
      : {}),
    ...(platformFilter ? { os: platformFilter } : {}),
  });

  const loadedAgents: FleetAgent[] = useMemo(
    () => agentsQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [agentsQuery.data?.pages]
  );

  const visibleAgents = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return loadedAgents;
    }
    return loadedAgents.filter(
      (agent) =>
        agent.agent_id.toLowerCase().includes(term) ||
        (agent.node?.name ?? '').toLowerCase().includes(term) ||
        (agent.node?.id ?? '').toLowerCase().includes(term)
    );
  }, [loadedAgents, search]);

  const selectableVisibleIds = useMemo(
    () =>
      visibleAgents
        .filter((agent) => agent.trust_status === 'ACTIVE')
        .map((agent) => agent.agent_id),
    [visibleAgents]
  );

  const loadedSet = useMemo(
    () => new Set(loadedAgents.map((agent) => agent.agent_id)),
    [loadedAgents]
  );
  const offscreenSelectedIds = useMemo(
    () => selectedAgentIds.filter((id) => !loadedSet.has(id)),
    [loadedSet, selectedAgentIds]
  );

  const allVisibleActiveSelected =
    selectableVisibleIds.length > 0 &&
    selectableVisibleIds.every((id) => selectedAgentIds.includes(id));

  function handleToggleAgent(agentId: string) {
    if (selectedAgentIds.includes(agentId)) {
      onChangeSelectedIds(selectedAgentIds.filter((id) => id !== agentId));
      return;
    }
    if (selectedAgentIds.length >= FLEET_DEPLOYMENT_MAX_TARGETS) {
      return;
    }
    onChangeSelectedIds([...selectedAgentIds, agentId]);
  }

  function handleToggleAllVisible() {
    if (selectableVisibleIds.length === 0) {
      return;
    }
    if (allVisibleActiveSelected) {
      const visibleSet = new Set(selectableVisibleIds);
      onChangeSelectedIds(selectedAgentIds.filter((id) => !visibleSet.has(id)));
      return;
    }
    const merged = Array.from(
      new Set([...selectedAgentIds, ...selectableVisibleIds])
    ).slice(0, FLEET_DEPLOYMENT_MAX_TARGETS);
    onChangeSelectedIds(merged);
  }

  return (
    <div className="space-y-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search target agents"
              placeholder="Filter by Agent ID, node name, or Node ID…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background pr-3 pl-8.5 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {platformFilter ? (
            <span className="inline-flex h-9 items-center rounded-md border border-primary/35 bg-primary/10 px-3 font-mono text-xs font-medium text-primary">
              {FLEET_OS_LABEL[platformFilter]} · Active agents only
            </span>
          ) : (
            <select
              aria-label="Filter target agents by trust status"
              value={trustFilter}
              onChange={(event) =>
                setTrustFilter(event.target.value as TargetTrustFilter)
              }
              className="h-9 cursor-pointer rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ACTIVE">Active trust only</option>
              <option value="ALL">All trust statuses</option>
              <option value="REVOKED">Revoked only</option>
            </select>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded border border-primary/35 bg-primary/10 px-2.5 py-1 font-mono font-semibold tabular-nums text-primary">
            {selectedAgentIds.length} selected
          </span>
          {selectedAgentIds.length > 0 ? (
            <button
              type="button"
              onClick={() => onChangeSelectedIds([])}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-2.5 text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          ) : null}
        </div>
      </div>

      {offscreenSelectedIds.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-border bg-background px-3 py-2">
          <span className="text-muted-foreground">
            Queued from previous selection ({offscreenSelectedIds.length}):
          </span>
          {offscreenSelectedIds.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => handleToggleAgent(id)}
              title={`Remove ${id}`}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-primary/35 bg-primary/10 px-2 py-0.5 font-mono text-primary hover:bg-primary/15"
            >
              <span>{id.slice(0, 8)}…</span>
              <X className="size-3" aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}

      <DeploymentTargetPickerTable
        visibleAgents={visibleAgents}
        selectedAgentIds={selectedAgentIds}
        allVisibleActiveSelected={allVisibleActiveSelected}
        isLoading={agentsQuery.isLoading}
        isError={agentsQuery.isError}
        error={agentsQuery.error}
        isFetching={agentsQuery.isFetching}
        hasNextPage={Boolean(agentsQuery.hasNextPage)}
        isFetchingNextPage={agentsQuery.isFetchingNextPage}
        onRetry={() => void agentsQuery.refetch()}
        onFetchNextPage={() => void agentsQuery.fetchNextPage()}
        onToggleAllVisible={handleToggleAllVisible}
        onToggleAgent={handleToggleAgent}
      />
    </div>
  );
}
