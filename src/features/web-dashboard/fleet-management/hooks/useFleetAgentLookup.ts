'use client';

import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useFleetAgentListQuery } from '@/hooks/fleet/use-fleet-inventory-queries';
import { queryKeys } from '@/lib/react-query/query-keys';
import { fleetInventoryService } from '@/services/fleet-inventory/fleet-inventory-service';
import type { FleetAgent } from '@/types/fleet-inventory';
import {
  FLEET_DEFAULT_STALE_TIME_MS,
  FLEET_INVENTORY_MAX_PAGE_LIMIT,
} from '../lib/fleet-constants';

const MAX_ON_DEMAND_AGENT_LOOKUPS = 50;

/**
 * Builds an Agent ID -> FleetAgent map from the first inventory page (50)
 * plus on-demand `GET /agents/:id` lookups for any referenced IDs beyond page 1.
 */
export function useFleetAgentLookup(
  targetAgentIds: readonly string[],
  enabled = true
): Map<string, FleetAgent> {
  const agentsQuery = useFleetAgentListQuery(
    { limit: FLEET_INVENTORY_MAX_PAGE_LIMIT },
    enabled
  );

  const pageIds = useMemo(
    () =>
      new Set((agentsQuery.data?.data ?? []).map((agent) => agent.agent_id)),
    [agentsQuery.data?.data]
  );

  const missingIds = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const rawId of targetAgentIds) {
      const id = rawId.trim();
      if (!id || pageIds.has(id) || seen.has(id)) {
        continue;
      }
      seen.add(id);
      list.push(id);
      if (list.length >= MAX_ON_DEMAND_AGENT_LOOKUPS) {
        break;
      }
    }
    return list;
  }, [pageIds, targetAgentIds]);

  const detailQueries = useQueries({
    queries: missingIds.map((agentId) => ({
      queryKey: queryKeys.fleetInventory.agents.detail(agentId),
      queryFn: () => fleetInventoryService.getAgent(agentId),
      enabled,
      staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    })),
  });

  return useMemo(() => {
    const map = new Map<string, FleetAgent>();
    for (const agent of agentsQuery.data?.data ?? []) {
      map.set(agent.agent_id, agent);
    }
    for (const query of detailQueries) {
      const agent = query.data?.data;
      if (agent) {
        map.set(agent.agent_id, agent);
      }
    }
    return map;
  }, [agentsQuery.data?.data, detailQueries]);
}
