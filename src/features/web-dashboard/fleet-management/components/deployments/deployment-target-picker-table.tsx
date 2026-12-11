'use client';

import CopyableUserId from '@/components/common/copyable-user-id';
import type { FleetAgent } from '@/types/fleet-inventory';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetTrustStatusBadge } from '../shared/fleet-status-badge';

interface DeploymentTargetPickerTableProps {
  visibleAgents: FleetAgent[];
  selectedAgentIds: string[];
  allVisibleActiveSelected: boolean;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onRetry: () => void;
  onFetchNextPage: () => void;
  onToggleAllVisible: () => void;
  onToggleAgent: (_agentId: string) => void;
}

export function DeploymentTargetPickerTable({
  visibleAgents,
  selectedAgentIds,
  allVisibleActiveSelected,
  isLoading,
  isError,
  error,
  isFetching,
  hasNextPage,
  isFetchingNextPage,
  onRetry,
  onFetchNextPage,
  onToggleAllVisible,
  onToggleAgent,
}: DeploymentTargetPickerTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-background">
      {isError ? (
        <FleetErrorState
          error={error}
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <FleetTableSkeleton rows={4} />
      ) : visibleAgents.length === 0 ? (
        <div className="p-8 text-center text-muted-foreground">
          No agents match the active target filters.
        </div>
      ) : (
        <div className="custom-scrollbar max-h-80 overflow-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="w-10 px-3 py-2">
                  <input
                    type="checkbox"
                    checked={allVisibleActiveSelected}
                    onChange={onToggleAllVisible}
                    aria-label="Select all visible active agents"
                    className="size-4 cursor-pointer accent-primary"
                  />
                </th>
                <th scope="col" className="px-3 py-2">
                  Node
                </th>
                <th scope="col" className="px-3 py-2">
                  Agent ID
                </th>
                <th scope="col" className="px-3 py-2">
                  Trust Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visibleAgents.map((agent) => {
                const isActive = agent.trust_status === 'ACTIVE';
                const checked = selectedAgentIds.includes(agent.agent_id);
                return (
                  <tr
                    key={agent.agent_id}
                    onClick={() => {
                      if (isActive) {
                        onToggleAgent(agent.agent_id);
                      }
                    }}
                    className={`${
                      isActive
                        ? 'cursor-pointer hover:bg-surface-2/70'
                        : 'opacity-60'
                    } ${checked ? 'bg-primary/5' : ''}`}
                  >
                    <td
                      className="px-3 py-2"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!isActive}
                        title={
                          isActive
                            ? undefined
                            : 'Revoked agents cannot receive deployments'
                        }
                        onChange={() => onToggleAgent(agent.agent_id)}
                        aria-label={`Select target ${agent.node?.name ?? agent.agent_id}`}
                        className="size-4 cursor-pointer accent-primary disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-mono font-medium text-foreground">
                        {agent.node?.name ?? 'Unbound'}
                      </div>
                      {agent.node?.id ? (
                        <div className="font-mono text-muted-foreground">
                          {agent.node.id.slice(0, 13)}…
                        </div>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">
                      <CopyableUserId value={agent.agent_id} size="xs" />
                    </td>
                    <td className="px-3 py-2">
                      <FleetTrustStatusBadge trustStatus={agent.trust_status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {hasNextPage ? (
        <div className="border-t border-border bg-surface-1 px-3 py-2 text-center">
          <button
            type="button"
            onClick={onFetchNextPage}
            disabled={isFetchingNextPage}
            className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            {isFetchingNextPage ? 'Loading more agents…' : 'Load more agents'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
