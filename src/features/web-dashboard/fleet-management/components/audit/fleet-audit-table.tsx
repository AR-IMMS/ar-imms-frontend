'use client';

import { ArrowUpRight, ChevronRight, ScrollText } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import type { FleetAuditEvent } from '@/types/fleet-rollout';
import { extractRevisionIdFromAuditEvent } from '../../lib/fleet-assignment-history';
import {
  extractAuditResource,
  normalizeAuditActor,
  normalizeAuditChanges,
} from '../../lib/fleet-audit-utils';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';

interface FleetAuditTableProps {
  events: FleetAuditEvent[];
  selectedEventKey: string | null;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  onRetry: () => void;
  onSelectEvent: (_event: FleetAuditEvent, _key: string) => void;
  onNavigateResource: (
    _target: 'configurations' | 'deployments' | 'policies' | 'inventory',
    _id: string
  ) => void;
}

export function getAuditEventKey(evt: FleetAuditEvent, index: number): string {
  return evt.event_id ?? `${evt.occurred_at ?? 'evt'}-${index}`;
}

export function FleetAuditTable({
  events,
  selectedEventKey,
  isLoading,
  isError,
  error,
  isFetching,
  onRetry,
  onSelectEvent,
  onNavigateResource,
}: FleetAuditTableProps) {
  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-1">
      {isError ? (
        <FleetErrorState
          error={error}
          fallbackMessage="Unable to load Fleet audit events. Check your filters and try again."
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <FleetTableSkeleton rows={6} />
      ) : events.length === 0 ? (
        <FleetEmptyState
          icon={ScrollText}
          title="No Fleet audit events found"
          description="No audit trail entries match the active filters or time window."
        />
      ) : (
        <div className="custom-scrollbar flex-1 min-h-0 overflow-auto">
          <table className="w-full min-w-[1040px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="px-4 py-2.5">
                  Occurred At
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Actor
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Action
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Resource
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Revision
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Changes
                </th>
                <th scope="col" className="w-9 px-4 py-2.5 text-right">
                  <span className="sr-only">Inspect audit event</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {events.map((evt, index) => {
                const key = getAuditEventKey(evt, index);
                const isSelected = selectedEventKey === key;
                const actor = normalizeAuditActor(evt.actor);
                const resource = extractAuditResource(evt);
                const revisionId = extractRevisionIdFromAuditEvent(evt);
                const changeRows = normalizeAuditChanges(evt.changes);
                const timestamp = evt.occurred_at ?? evt.recorded_at;

                return (
                  <tr
                    key={key}
                    onClick={() => onSelectEvent(evt, key)}
                    className={`group cursor-pointer transition-colors ${
                      isSelected ? 'bg-primary/5' : 'hover:bg-surface-2/70'
                    }`}
                  >
                    <td className="px-4 py-2.5 align-middle whitespace-nowrap font-mono tabular-nums text-foreground">
                      {formatFleetTimestamp(timestamp)}
                    </td>

                    <td className="px-3 py-2.5 align-top">
                      {actor.kind === 'user' ? (
                        <FleetActorIdentity
                          actorId={actor.id}
                          layout="stacked"
                        />
                      ) : (
                        <div className="space-y-0.5">
                          <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs uppercase text-muted-foreground">
                            {actor.kind}
                          </span>
                          <div className="max-w-44 truncate font-mono text-foreground">
                            {actor.id}
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-2.5 align-middle">
                      <span className="inline-block rounded border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-xs font-medium text-primary">
                        {evt.action ?? evt.event_type ?? 'EVENT'}
                      </span>
                    </td>

                    <td
                      className="px-3 py-2.5 align-top"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {resource ? (
                        <div className="space-y-0.5">
                          <div className="font-mono text-muted-foreground">
                            {resource.type}
                          </div>
                          <div className="flex items-center gap-1">
                            {resource.id ? (
                              <CopyableUserId value={resource.id} size="xs" />
                            ) : (
                              <span className="font-mono text-muted-foreground">
                                —
                              </span>
                            )}
                            {resource.routeTarget && resource.id ? (
                              <button
                                type="button"
                                title={`Open in ${resource.routeTarget}`}
                                aria-label={`Open ${resource.type} ${resource.id}`}
                                onClick={() =>
                                  onNavigateResource(
                                    resource.routeTarget!,
                                    resource.id
                                  )
                                }
                                className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <ArrowUpRight
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      ) : (
                        <span className="font-mono text-muted-foreground">
                          —
                        </span>
                      )}
                    </td>

                    <td
                      className="px-3 py-2.5 align-middle"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {revisionId ? (
                        <CopyableUserId value={revisionId} size="xs" />
                      ) : (
                        <span className="font-mono text-muted-foreground">
                          —
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-2.5 align-middle font-mono tabular-nums text-muted-foreground">
                      {changeRows.length > 0
                        ? `${changeRows.length} ${changeRows.length === 1 ? 'field' : 'fields'}`
                        : '—'}
                    </td>

                    <td className="px-4 py-2.5 align-middle text-right">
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
