'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ArrowUpRight, ChevronRight, Radio } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { Tooltip } from '@/components/common/tooltip';
import type { FleetAgent } from '@/types/fleet-inventory';
import {
  FLEET_MAX_VISIBLE_HOST_TAGS,
  formatFleetTimestamp,
  getFleetSearchResultMessage,
} from '../../lib/fleet-ui-constants';
import type { FleetInventoryFilterStatus } from './fleet-inventory-filters';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import {
  FleetConnectivityBadge,
  FleetOsBadge,
  FleetTrustStatusBadge,
} from '../shared/fleet-status-badge';

export interface MappedNodeInfo {
  name: string;
  rackId: string | null;
}

interface FleetInventoryTableProps {
  agents: FleetAgent[];
  nodeLookup: Map<string, MappedNodeInfo>;
  selectedAgentId: string | null;
  selectedBulkAgentIds: string[];
  searchStatus: FleetInventoryFilterStatus;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  canManageEnrollment: boolean;
  onRetry: () => void;
  onSelectAgent: (_agentId: string) => void;
  onToggleBulkAgent: (_agentId: string) => void;
  onToggleAllVisible: () => void;
  onOpenEnroll: () => void;
}

export function FleetInventoryTable({
  agents,
  nodeLookup,
  selectedAgentId,
  selectedBulkAgentIds,
  searchStatus,
  isLoading,
  isError,
  error,
  isFetching,
  canManageEnrollment,
  onRetry,
  onSelectAgent,
  onToggleBulkAgent,
  onToggleAllVisible,
  onOpenEnroll,
}: FleetInventoryTableProps) {
  const selectAllRef = useRef<HTMLInputElement>(null);
  const selectedVisibleCount = agents.filter((agent) =>
    selectedBulkAgentIds.includes(agent.agent_id)
  ).length;
  const allVisibleSelected =
    agents.length > 0 && selectedVisibleCount === agents.length;
  const someVisibleSelected =
    selectedVisibleCount > 0 && selectedVisibleCount < agents.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const resultMessage = getFleetSearchResultMessage(searchStatus);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface-1">
      {resultMessage ? (
        <div className="p-8 text-center text-sm text-muted-foreground">
          {resultMessage}
        </div>
      ) : isError ? (
        <FleetErrorState
          error={error}
          fallbackMessage="Unable to load Fleet agents. Check your permissions and try again."
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <FleetTableSkeleton rows={5} />
      ) : agents.length === 0 ? (
        <FleetEmptyState
          icon={Radio}
          title="No enrolled agents found"
          description="Enroll a telemetry agent on a registered Node or adjust your active inventory filters."
          action={
            canManageEnrollment ? (
              <button
                type="button"
                onClick={onOpenEnroll}
                className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Enroll Agent
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="custom-scrollbar overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-surface-2/80 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="w-10 px-3 py-3">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={onToggleAllVisible}
                    aria-label="Select all visible agents"
                    className="size-4 cursor-pointer accent-primary"
                  />
                </th>
                <th scope="col" className="px-3 py-3">
                  Agent & Host
                </th>
                <th scope="col" className="px-3 py-3">
                  Mapped Node
                </th>
                <th scope="col" className="px-3 py-3">
                  OS, Env & Tags
                </th>
                <th scope="col" className="px-3 py-3 text-center">
                  Trust Status
                </th>
                <th scope="col" className="px-3 py-3">
                  Connectivity
                </th>
                <th scope="col" className="px-3 py-3">
                  Enrolled
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  <span className="sr-only">Inspect agent</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {agents.map((agent) => {
                const isSelected = selectedAgentId === agent.agent_id;
                const isChecked = selectedBulkAgentIds.includes(agent.agent_id);
                const nodeInfo = nodeLookup.get(agent.node_id);
                const nodeHref = nodeInfo?.rackId
                  ? `/monitoring/${encodeURIComponent(nodeInfo.rackId)}/${encodeURIComponent(agent.node_id)}`
                  : '/assets';
                const tagEntries = Object.entries(agent.host_tags ?? {});
                const visibleTags = tagEntries.slice(
                  0,
                  FLEET_MAX_VISIBLE_HOST_TAGS
                );
                const hiddenTags = tagEntries.slice(
                  FLEET_MAX_VISIBLE_HOST_TAGS
                );

                return (
                  <tr
                    key={agent.agent_id}
                    onClick={() => onSelectAgent(agent.agent_id)}
                    className={`group cursor-pointer transition-colors ${
                      isSelected ? 'bg-primary/5' : 'hover:bg-surface-2/70'
                    }`}
                  >
                    <td
                      className="px-3 py-3"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => onToggleBulkAgent(agent.agent_id)}
                        aria-label={`Select agent ${agent.hostname || agent.agent_id}`}
                        className="size-4 cursor-pointer accent-primary"
                      />
                    </td>

                    <td className="px-3 py-3">
                      <div className="min-w-0 space-y-1">
                        <div className="truncate font-mono text-sm font-medium text-foreground">
                          {agent.hostname || 'Unnamed host'}
                        </div>
                        <div onClick={(event) => event.stopPropagation()}>
                          <CopyableUserId value={agent.agent_id} />
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3">
                      <div
                        className="min-w-0 space-y-1"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={nodeHref}
                            title={
                              nodeInfo?.rackId
                                ? 'Open node in Monitoring'
                                : 'Open Asset Management'
                            }
                            className="inline-flex max-w-44 items-center gap-1 truncate font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span className="truncate">
                              {nodeInfo?.name ?? 'View mapped node'}
                            </span>
                            <ArrowUpRight
                              className="size-3.5 shrink-0"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                        <CopyableUserId value={agent.node_id} />
                      </div>
                    </td>

                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <FleetOsBadge os={agent.os} />
                        {agent.env ? (
                          <span className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-foreground">
                            {agent.env}
                          </span>
                        ) : null}
                        {visibleTags.map(([key, val]) => (
                          <span
                            key={key}
                            className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                          >
                            {key}={val}
                          </span>
                        ))}
                        {hiddenTags.length > 0 ? (
                          <Tooltip
                            enabled
                            content={hiddenTags
                              .map(([key, val]) => `${key}=${val}`)
                              .join(', ')}
                          >
                            <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                              +{hiddenTags.length}
                            </span>
                          </Tooltip>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-3 py-3 text-center">
                      <FleetTrustStatusBadge trustStatus={agent.trust_status} />
                    </td>

                    <td className="px-3 py-3">
                      <div className="space-y-1">
                        <FleetConnectivityBadge
                          connectivity={agent.connectivity}
                        />
                        <div className="font-mono text-xs tabular-nums text-muted-foreground">
                          Seen {formatFleetTimestamp(agent.last_seen_at)}
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3 font-mono text-xs tabular-nums text-muted-foreground">
                      {formatFleetTimestamp(agent.enrolled_at)}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <ChevronRight
                        aria-hidden="true"
                        className={`ml-auto size-4 transition-colors ${
                          isSelected
                            ? 'text-primary'
                            : 'text-muted-foreground group-hover:text-primary'
                        }`}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
