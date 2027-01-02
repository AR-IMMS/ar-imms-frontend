'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  Clock,
  Lock,
  Monitor,
  Radio,
  Server,
  Terminal,
} from 'lucide-react';
import type {
  FleetAgent,
  FleetAgentConfigState,
  FleetAgentOs,
} from '@/types/fleet-inventory';
import {
  FLEET_CONFIG_STATE_LABEL,
  FLEET_OS_LABEL,
} from '../../lib/fleet-constants';
import {
  FLEET_CONFIG_STATE_STYLES,
  formatFleetRelativeTime,
  formatFleetTimestamp,
  getFleetSearchResultMessage,
} from '../../lib/fleet-ui-constants';
import type { FleetInventoryFilterStatus } from './fleet-inventory-filters';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';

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
  showBulkSelection?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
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

function renderOsIcon(os?: string | null) {
  const normalized = os?.toLowerCase();
  if (normalized === 'linux') {
    return (
      <Terminal
        className="size-3.5 shrink-0 text-muted-foreground"
        strokeWidth={1.8}
        aria-hidden="true"
      />
    );
  }
  if (normalized === 'windows') {
    return (
      <Monitor
        className="size-3.5 shrink-0 text-muted-foreground"
        strokeWidth={1.8}
        aria-hidden="true"
      />
    );
  }
  return (
    <Server
      className="size-3.5 shrink-0 text-muted-foreground"
      strokeWidth={1.8}
      aria-hidden="true"
    />
  );
}

function renderConfigStateIcon(state: FleetAgentConfigState) {
  switch (state) {
    case 'CONVERGED':
      return (
        <CheckCircle2
          className="size-3.5 shrink-0"
          strokeWidth={2}
          aria-hidden="true"
        />
      );
    case 'PENDING':
      return (
        <Clock
          className="size-3.5 shrink-0"
          strokeWidth={2}
          aria-hidden="true"
        />
      );
    case 'ERROR':
      return (
        <AlertTriangle
          className="size-3.5 shrink-0"
          strokeWidth={2}
          aria-hidden="true"
        />
      );
    case 'UNASSIGNED':
    default:
      return (
        <CircleDashed
          className="size-3.5 shrink-0"
          strokeWidth={2}
          aria-hidden="true"
        />
      );
  }
}

function formatCollectorVersion(version?: string | null): string | null {
  if (!version) {
    return null;
  }
  const trimmed = version.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.startsWith('v') ? trimmed : `v${trimmed}`;
}

export function FleetInventoryTable({
  agents,
  nodeLookup,
  selectedAgentId,
  selectedBulkAgentIds,
  searchStatus,
  showBulkSelection = true,
  emptyTitle = 'No enrolled agents found',
  emptyDescription = 'Enroll a telemetry agent on a registered Node or adjust your active inventory filters.',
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
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-1">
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
          title={emptyTitle}
          description={emptyDescription}
          action={
            canManageEnrollment && showBulkSelection ? (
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
        <div className="custom-scrollbar flex-1 min-h-0 overflow-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border text-xs font-semibold text-muted-foreground">
                {showBulkSelection ? (
                  <th scope="col" className="w-10 px-4 py-3">
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={onToggleAllVisible}
                      aria-label="Select all visible agents"
                      className="size-4 cursor-pointer accent-primary"
                    />
                  </th>
                ) : null}
                <th scope="col" className="px-4 py-3">
                  Host / Node
                </th>
                <th scope="col" className="px-4 py-3">
                  Connectivity
                </th>
                <th scope="col" className="px-4 py-3">
                  Platform & Version
                </th>
                <th scope="col" className="px-4 py-3">
                  Config State
                </th>
                <th scope="col" className="px-4 py-3">
                  Governance
                </th>
                <th scope="col" className="w-10 px-4 py-3 text-right">
                  <span className="sr-only">Inspect agent</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {agents.map((agent) => {
                const isSelected = selectedAgentId === agent.agent_id;
                const isChecked = selectedBulkAgentIds.includes(agent.agent_id);
                const nodeId = agent.node?.id;
                const lookupInfo = nodeId ? nodeLookup.get(nodeId) : undefined;
                const nodeName =
                  agent.node?.name ?? lookupInfo?.name ?? agent.hostname;
                const nodeHref =
                  nodeId && lookupInfo?.rackId
                    ? `/monitoring/${encodeURIComponent(lookupInfo.rackId)}/${encodeURIComponent(nodeId)}`
                    : '/assets';

                const identityParts = [
                  agent.primary_ip?.trim(),
                  agent.hostname?.trim(),
                ].filter((part): part is string => Boolean(part));
                const identitySubline =
                  identityParts.length > 0
                    ? identityParts.join(' · ')
                    : agent.agent_id;

                const osDisplay =
                  agent.os_version?.trim() ||
                  (agent.os
                    ? (FLEET_OS_LABEL[agent.os as FleetAgentOs] ?? agent.os)
                    : null);
                const versionDisplay = formatCollectorVersion(
                  agent.collector_version
                );
                const platformLine =
                  osDisplay && versionDisplay
                    ? `${osDisplay} · ${versionDisplay}`
                    : (osDisplay ?? versionDisplay);

                const isOnline = agent.connectivity === 'ONLINE';
                const isOffline = agent.connectivity === 'OFFLINE';

                return (
                  <tr
                    key={agent.agent_id}
                    onClick={() => onSelectAgent(agent.agent_id)}
                    className={`group cursor-pointer transition-colors ${
                      isSelected ? 'bg-primary/5' : 'hover:bg-surface-2/70'
                    }`}
                  >
                    {showBulkSelection ? (
                      <td
                        className="px-4 py-3 align-middle"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => onToggleBulkAgent(agent.agent_id)}
                          aria-label={`Select agent ${nodeName || agent.agent_id}`}
                          className="size-4 cursor-pointer accent-primary"
                        />
                      </td>
                    ) : null}

                    <td className="px-4 py-3 align-middle">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="max-w-56 truncate text-sm font-semibold text-foreground">
                            {nodeName ?? 'Unbound'}
                          </span>
                          {nodeId ? (
                            <Link
                              href={nodeHref}
                              onClick={(event) => event.stopPropagation()}
                              title={
                                lookupInfo?.rackId
                                  ? 'Open node in Monitoring'
                                  : 'Open Asset Management'
                              }
                              aria-label={`Open ${nodeName ?? 'mapped node'}`}
                              className="inline-flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <ArrowUpRight
                                className="size-3.5"
                                strokeWidth={1.8}
                                aria-hidden="true"
                              />
                            </Link>
                          ) : null}
                        </div>
                        <div
                          title={identitySubline}
                          className="max-w-64 truncate font-mono text-xs tabular-nums text-muted-foreground"
                        >
                          {identitySubline}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={`size-2 shrink-0 rounded-full ${
                              isOnline
                                ? 'bg-neon-green'
                                : isOffline
                                  ? 'bg-critical'
                                  : 'bg-muted-foreground'
                            }`}
                          />
                          <span
                            className={`text-xs font-semibold ${
                              isOnline
                                ? 'text-neon-green'
                                : isOffline
                                  ? 'text-critical'
                                  : 'text-muted-foreground'
                            }`}
                          >
                            {isOnline ? 'Online' : isOffline ? 'Offline' : '—'}
                          </span>
                        </div>
                        <div
                          title={
                            agent.last_seen_at
                              ? formatFleetTimestamp(agent.last_seen_at)
                              : undefined
                          }
                          className="text-xs text-muted-foreground"
                        >
                          {agent.last_seen_at
                            ? `Last seen: ${formatFleetRelativeTime(agent.last_seen_at)}`
                            : agent.connectivity
                              ? 'Never connected'
                              : '—'}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                          {renderOsIcon(agent.os)}
                          <span className="max-w-56 truncate">
                            {platformLine ?? '—'}
                          </span>
                        </div>
                        <div className="font-mono text-xs text-muted-foreground">
                          {agent.env ? `env: ${agent.env}` : 'env: —'}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      {agent.config_state ? (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                            FLEET_CONFIG_STATE_STYLES[agent.config_state]
                          }`}
                        >
                          {renderConfigStateIcon(agent.config_state)}
                          <span>
                            {FLEET_CONFIG_STATE_LABEL[agent.config_state]}
                          </span>
                        </span>
                      ) : (
                        <span className="font-mono text-muted-foreground">
                          —
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 align-middle">
                      {agent.managed_by === 'POLICY' ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center rounded border border-purple/35 bg-purple/15 px-2 py-0.5 text-xs font-semibold text-purple">
                            Policy
                          </span>
                          <div
                            title={agent.policy?.name ?? undefined}
                            className="max-w-52 truncate text-xs text-purple"
                          >
                            Auto (Policy: {agent.policy?.name ?? 'Assigned'})
                          </div>
                        </div>
                      ) : agent.managed_by === 'MANUAL' ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 rounded border border-amber/35 bg-amber/15 px-2 py-0.5 text-xs font-semibold text-amber">
                            <Lock
                              className="size-3 shrink-0"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            <span>Manual</span>
                          </span>
                          <div className="text-xs text-amber">
                            Pinned (Manual)
                          </div>
                        </div>
                      ) : (
                        <span className="font-mono text-muted-foreground">
                          —
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right align-middle">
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
