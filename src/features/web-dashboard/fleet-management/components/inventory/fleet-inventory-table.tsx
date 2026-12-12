'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ArrowUpRight, ChevronRight, Radio } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import type {
  FleetAgent,
  FleetAgentTrustStatus,
} from '@/types/fleet-inventory';
import { FLEET_ASSOCIATION_STATUS_LABEL } from '../../lib/fleet-constants';
import { getFleetSearchResultMessage } from '../../lib/fleet-ui-constants';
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

const TRUST_TEXT_TONE: Record<FleetAgentTrustStatus, string> = {
  ACTIVE: 'text-neon-green',
  REVOKED: 'text-critical',
  UNKNOWN: 'text-muted-foreground',
};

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
        <div className="custom-scrollbar flex-1 min-h-0 overflow-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="w-10 px-3 py-2.5">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={onToggleAllVisible}
                    aria-label="Select all visible agents"
                    className="size-4 cursor-pointer accent-primary"
                  />
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Node
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Agent ID
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Association ID
                </th>
                <th scope="col" className="px-3 py-2.5 text-center">
                  Association Status
                </th>
                <th scope="col" className="px-3 py-2.5 text-center">
                  Trust Status
                </th>
                <th scope="col" className="w-9 px-3 py-2.5 text-right">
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
                const nodeName = agent.node?.name ?? lookupInfo?.name;
                const nodeHref =
                  nodeId && lookupInfo?.rackId
                    ? `/monitoring/${encodeURIComponent(lookupInfo.rackId)}/${encodeURIComponent(nodeId)}`
                    : '/assets';
                const association = agent.asset_association;

                return (
                  <tr
                    key={agent.agent_id}
                    onClick={() => onSelectAgent(agent.agent_id)}
                    className={`group cursor-pointer transition-colors ${
                      isSelected ? 'bg-primary/5' : 'hover:bg-surface-2/70'
                    }`}
                  >
                    <td
                      className="px-3 py-2"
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

                    <td className="px-3 py-2">
                      {nodeId ? (
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="max-w-52 truncate font-mono text-sm font-medium text-foreground">
                              {nodeName ?? 'Unnamed node'}
                            </span>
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
                          </div>
                          <div
                            title={nodeId}
                            className="max-w-52 truncate font-mono text-xs tabular-nums text-muted-foreground"
                          >
                            {nodeId}
                          </div>
                        </div>
                      ) : (
                        <span className="font-mono text-muted-foreground">
                          Unbound
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-2">
                      <CopyableUserId value={agent.agent_id} />
                    </td>

                    <td className="px-3 py-2">
                      {association ? (
                        <div className="flex items-center gap-2.5">
                          <CopyableUserId
                            value={association.asset_association_id}
                          />
                        </div>
                      ) : (
                        <span className="font-mono text-muted-foreground">
                          —
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-2 text-center font-mono text-xs font-semibold uppercase">
                      {association ? (
                        <span
                          className={` ${
                            association.association_status === 'ACTIVE'
                              ? 'text-neon-green'
                              : 'text-critical'
                          }`}
                        >
                          {
                            FLEET_ASSOCIATION_STATUS_LABEL[
                              association.association_status
                            ]
                          }
                        </span>
                      ) : (
                        <span className="font-mono text-muted-foreground">
                          —
                        </span>
                      )}
                    </td>

                    <td
                      className={`px-3 py-2 text-center font-mono text-xs font-semibold uppercase ${TRUST_TEXT_TONE[agent.trust_status]}`}
                    >
                      {agent.trust_status}
                    </td>

                    <td className="px-3 py-2 text-right">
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
