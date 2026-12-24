'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, History } from 'lucide-react';
import { DetailSection } from '@/components/common/detail-section';
import { useFleetAgentAuditListQuery } from '@/hooks/fleet/use-fleet-config-queries';
import type { FleetAgentAuditListParams } from '@/types/fleet-rollout';
import { useCursorPagination } from '../../hooks/useCursorPagination';
import { getFleetAuditActionMeta } from '../../lib/fleet-audit-labels';
import {
  isInvalidAuditCursorError,
  toIsoDateTimeOrUndefined,
} from '../../lib/fleet-audit-utils';
import { FLEET_AUDIT_KNOWN_ACTIONS } from '../../lib/fleet-constants';
import {
  FLEET_AUDIT_LIST_LIMIT,
  FLEET_ROUTES,
  FLEET_SEARCH_DEBOUNCE_MS,
} from '../../lib/fleet-ui-constants';
import { FleetAuditTimeMenu } from '../audit/fleet-audit-time-menu';
import { FleetCursorPagination } from '../shared/fleet-cursor-pagination';
import {
  FleetFilterChipsBar,
  useFilterMenuDismiss,
  type FleetActiveFilterChip,
} from '../shared/fleet-filter-menu';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { AgentActivityItem } from './agent-activity-item';

export function AgentActivitySection({ agentId }: { agentId: string }) {
  const [actionFilter, setActionFilter] = useState('');
  const [debouncedAction, setDebouncedAction] = useState('');
  const [fromLocal, setFromLocal] = useState('');
  const [toLocal, setToLocal] = useState('');
  const [openMenu, setOpenMenu] = useState<'action' | 'time' | null>(null);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const filterRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => setOpenMenu(null), []);
  useFilterMenuDismiss(filterRef, openMenu !== null, closeMenu);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedAction(actionFilter.trim()),
      FLEET_SEARCH_DEBOUNCE_MS
    );
    return () => window.clearTimeout(timer);
  }, [actionFilter]);

  const { cursor, pageIndex, hasPrevious, goToNext, goToPrevious, reset } =
    useCursorPagination();

  const queryParams: FleetAgentAuditListParams = useMemo(() => {
    const fromIso = toIsoDateTimeOrUndefined(fromLocal);
    const toIso = toIsoDateTimeOrUndefined(toLocal);
    return {
      limit: FLEET_AUDIT_LIST_LIMIT,
      ...(debouncedAction ? { action: debouncedAction } : {}),
      ...(fromIso ? { from: fromIso } : {}),
      ...(toIso ? { to: toIso } : {}),
      ...(cursor ? { cursor } : {}),
    };
  }, [cursor, debouncedAction, fromLocal, toLocal]);

  const auditQuery = useFleetAgentAuditListQuery(agentId, queryParams);
  const auditItems = auditQuery.data?.data ?? [];
  const nextCursor = auditQuery.data?.pagination.next_cursor;
  const invalidCursor =
    auditQuery.isError && isInvalidAuditCursorError(auditQuery.error);

  const activeChips: FleetActiveFilterChip[] = [];
  if (actionFilter.trim()) {
    activeChips.push({
      key: 'action',
      label: `Action: ${getFleetAuditActionMeta(actionFilter.trim()).label}`,
      onClear: () => {
        setActionFilter('');
        setDebouncedAction('');
        reset();
      },
    });
  }
  if (fromLocal || toLocal) {
    activeChips.push({
      key: 'time',
      label: `Time: ${fromLocal || '…'} → ${toLocal || 'now'}`,
      mono: true,
      onClear: () => {
        setFromLocal('');
        setToLocal('');
        reset();
      },
    });
  }

  return (
    <DetailSection
      title="Agent Activity"
      count={auditItems.length}
      icon={<History className="size-3.5 text-primary" strokeWidth={1.8} />}
      rightSlot={
        <Link
          href={`${FLEET_ROUTES.audit}?agent_id=${encodeURIComponent(agentId)}`}
          className="inline-flex h-7 items-center gap-1 rounded border border-border bg-surface-1 px-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <span>Open in Audit Log</span>
        </Link>
      }
    >
      <div ref={filterRef} className="space-y-3 p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            aria-label="Filter agent activity by action"
            placeholder="Filter by action (e.g. fleet.assignment.updated)…"
            value={actionFilter}
            onChange={(event) => {
              setActionFilter(event.target.value);
              reset();
            }}
            className="h-9 min-w-52 flex-1 rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />

          <div className="relative">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={openMenu === 'action'}
              onClick={() =>
                setOpenMenu((cur) => (cur === 'action' ? null : 'action'))
              }
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-surface-2 hover:text-foreground"
            >
              <span>Presets</span>
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </button>
            {openMenu === 'action' ? (
              <div
                role="listbox"
                aria-label="Agent audit action presets"
                className="custom-scrollbar absolute right-0 top-full z-20 mt-1.5 max-h-56 w-68 overflow-y-auto rounded-lg border border-border bg-popover py-1 shadow-md"
              >
                {FLEET_AUDIT_KNOWN_ACTIONS.map((act) => {
                  const meta = getFleetAuditActionMeta(act);
                  return (
                    <button
                      key={act}
                      type="button"
                      role="option"
                      title={act}
                      aria-selected={actionFilter === act}
                      onClick={() => {
                        setActionFilter(act);
                        setDebouncedAction(act);
                        reset();
                        setOpenMenu(null);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-left text-xs ${
                        actionFilter === act
                          ? 'bg-primary/10 font-semibold text-primary'
                          : 'text-popover-foreground hover:bg-surface-2'
                      }`}
                    >
                      <span className="truncate">{meta.label}</span>
                      <span className="truncate font-mono text-[10px] text-muted-foreground">
                        {act}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <FleetAuditTimeMenu
            fromLocal={fromLocal}
            toLocal={toLocal}
            isOpen={openMenu === 'time'}
            onToggleOpen={() =>
              setOpenMenu((cur) => (cur === 'time' ? null : 'time'))
            }
            onChangeRange={(nextFrom, nextTo) => {
              setFromLocal(nextFrom);
              setToLocal(nextTo);
              reset();
            }}
            onClose={closeMenu}
          />
        </div>

        <FleetFilterChipsBar chips={activeChips} />

        {invalidCursor ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-md border border-amber/40 bg-amber/10 px-3 py-2 text-amber"
          >
            <span>Invalid or expired audit cursor.</span>
            <button
              type="button"
              onClick={() => reset()}
              className="cursor-pointer font-semibold underline"
            >
              Reset to First Page
            </button>
          </div>
        ) : null}

        {auditQuery.isError && !invalidCursor ? (
          <FleetErrorState
            error={auditQuery.error}
            onRetry={() => void auditQuery.refetch()}
            isRetrying={auditQuery.isFetching}
          />
        ) : auditQuery.isLoading ? (
          <FleetTableSkeleton rows={3} />
        ) : auditItems.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-background p-5 text-center text-muted-foreground">
            No audit events match this filter.
          </div>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-background">
            {auditItems.map((evt, idx) => {
              const eventKey = evt.event_id || String(idx);
              return (
                <AgentActivityItem
                  key={eventKey}
                  event={evt}
                  isExpanded={expandedKey === eventKey}
                  onToggleExpand={() =>
                    setExpandedKey(expandedKey === eventKey ? null : eventKey)
                  }
                />
              );
            })}
          </div>
        )}

        {auditItems.length > 0 || hasPrevious ? (
          <FleetCursorPagination
            pageIndex={pageIndex}
            itemCount={auditItems.length}
            hasPrevious={hasPrevious}
            nextCursor={nextCursor}
            canQuery
            isLoading={auditQuery.isLoading || auditQuery.isPlaceholderData}
            isFetching={auditQuery.isFetching}
            isError={auditQuery.isError}
            onPrevious={() => {
              setExpandedKey(null);
              goToPrevious();
            }}
            onNext={() => {
              setExpandedKey(null);
              goToNext(nextCursor);
            }}
          />
        ) : null}
      </div>
    </DetailSection>
  );
}
