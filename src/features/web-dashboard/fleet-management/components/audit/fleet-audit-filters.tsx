'use client';

import { useCallback, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import {
  FLEET_AUDIT_KNOWN_ACTIONS,
  FLEET_AUDIT_PAGE_SIZE_OPTIONS,
} from '../../lib/fleet-constants';
import { isFleetUuid } from '../shared/fleet-actor-identity';
import {
  FleetFilterChipsBar,
  FleetFilterTextMenu,
  useFilterMenuDismiss,
  type FleetActiveFilterChip,
} from '../shared/fleet-filter-menu';
import { FleetAuditTimeMenu } from './fleet-audit-time-menu';

export interface FleetAuditFilterValues {
  agentId: string;
  actorId: string;
  action: string;
  revisionId: string;
  fromLocal: string;
  toLocal: string;
  limit: number;
}

type OpenMenu = 'action' | 'agent' | 'actor' | 'revision' | 'time' | null;

interface FleetAuditFiltersProps {
  values: FleetAuditFilterValues;
  onChange: (_patch: Partial<FleetAuditFilterValues>) => void;
  onClearAll: () => void;
}

export function FleetAuditFilters({
  values,
  onChange,
  onClearAll,
}: FleetAuditFiltersProps) {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => setOpenMenu(null), []);
  useFilterMenuDismiss(containerRef, openMenu !== null, closeMenu);

  const cleanAgent = values.agentId.trim();
  const cleanRevision = values.revisionId.trim();
  const invalidAgentUuid = Boolean(cleanAgent && !isFleetUuid(cleanAgent));
  const invalidRevisionUuid = Boolean(
    cleanRevision && !isFleetUuid(cleanRevision)
  );

  const activeChips: FleetActiveFilterChip[] = [];
  if (values.action.trim()) {
    activeChips.push({
      key: 'action',
      label: `Action: ${values.action.trim()}`,
      mono: true,
      onClear: () => onChange({ action: '' }),
    });
  }
  if (cleanAgent) {
    activeChips.push({
      key: 'agent',
      label: `Agent ID: ${cleanAgent}`,
      mono: true,
      onClear: () => onChange({ agentId: '' }),
    });
  }
  if (values.actorId.trim()) {
    activeChips.push({
      key: 'actor',
      label: `Actor: ${values.actorId.trim()}`,
      mono: true,
      onClear: () => onChange({ actorId: '' }),
    });
  }
  if (cleanRevision) {
    activeChips.push({
      key: 'revision',
      label: `Revision ID: ${cleanRevision}`,
      mono: true,
      onClear: () => onChange({ revisionId: '' }),
    });
  }
  if (values.fromLocal || values.toLocal) {
    activeChips.push({
      key: 'time',
      label: `Time: ${values.fromLocal || '…'} → ${values.toLocal || 'now'}`,
      mono: true,
      onClear: () => onChange({ fromLocal: '', toLocal: '' }),
    });
  }

  const toggle = (menu: Exclude<OpenMenu, null>) =>
    setOpenMenu((cur) => (cur === menu ? null : menu));

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Fleet audit log filters"
      className="space-y-2.5 rounded-lg border border-border bg-surface-1 p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filter by action"
            placeholder="Filter by exact action (e.g. fleet.revision.created)…"
            value={values.action}
            onChange={(event) => onChange({ action: event.target.value })}
            className="h-9 w-full rounded-md border border-input bg-background pr-8 pl-9 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {values.action ? (
            <button
              type="button"
              onClick={() => onChange({ action: '' })}
              aria-label="Clear action filter"
              className="absolute top-1/2 right-2 inline-flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={openMenu === 'action'}
            onClick={() => toggle('action')}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>Action Presets</span>
            <ChevronDown className="size-3.5" aria-hidden="true" />
          </button>

          {openMenu === 'action' ? (
            <div
              role="listbox"
              aria-label="Known Fleet audit actions"
              className="custom-scrollbar absolute left-0 top-full z-20 mt-1.5 max-h-64 w-72 overflow-y-auto rounded-lg border border-border bg-popover py-1 shadow-md"
            >
              {FLEET_AUDIT_KNOWN_ACTIONS.map((act) => (
                <button
                  key={act}
                  type="button"
                  role="option"
                  aria-selected={values.action === act}
                  onClick={() => {
                    onChange({ action: act });
                    setOpenMenu(null);
                  }}
                  className={`flex w-full cursor-pointer items-center px-3 py-1.5 text-left font-mono text-xs transition-colors ${
                    values.action === act
                      ? 'bg-primary/10 font-semibold text-primary'
                      : 'text-popover-foreground hover:bg-surface-2'
                  }`}
                >
                  {act}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <FleetFilterTextMenu
          label="Agent"
          value={values.agentId}
          placeholder="Agent UUID…"
          inputLabel="Filter by Agent ID (UUID)"
          isOpen={openMenu === 'agent'}
          onToggleOpen={() => toggle('agent')}
          onChange={(next) => onChange({ agentId: next })}
          onClose={closeMenu}
        />

        <FleetFilterTextMenu
          label="Actor"
          value={values.actorId}
          placeholder="User UUID or service ID…"
          inputLabel="Filter by Actor ID"
          isOpen={openMenu === 'actor'}
          onToggleOpen={() => toggle('actor')}
          onChange={(next) => onChange({ actorId: next })}
          onClose={closeMenu}
        />

        <FleetFilterTextMenu
          label="Revision"
          value={values.revisionId}
          placeholder="Revision UUID…"
          inputLabel="Filter by Revision ID (UUID)"
          align="right"
          isOpen={openMenu === 'revision'}
          onToggleOpen={() => toggle('revision')}
          onChange={(next) => onChange({ revisionId: next })}
          onClose={closeMenu}
        />

        <FleetAuditTimeMenu
          fromLocal={values.fromLocal}
          toLocal={values.toLocal}
          isOpen={openMenu === 'time'}
          onToggleOpen={() => toggle('time')}
          onChangeRange={(fromLocal, toLocal) =>
            onChange({ fromLocal, toLocal })
          }
          onClose={closeMenu}
        />

        <select
          aria-label="Rows per page"
          value={values.limit}
          onChange={(event) => onChange({ limit: Number(event.target.value) })}
          className="h-9 cursor-pointer rounded-md border border-border bg-surface-1 px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {FLEET_AUDIT_PAGE_SIZE_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt} / page
            </option>
          ))}
        </select>

        {activeChips.length > 0 ? (
          <button
            type="button"
            onClick={onClearAll}
            className="h-9 cursor-pointer rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            Clear all
          </button>
        ) : null}
      </div>

      {invalidAgentUuid || invalidRevisionUuid ? (
        <p className="text-xs text-amber">
          Enter a complete valid UUID for{' '}
          {[
            invalidAgentUuid ? 'Agent ID' : null,
            invalidRevisionUuid ? 'Revision ID' : null,
          ]
            .filter(Boolean)
            .join(' & ')}{' '}
          to apply the backend UUID filter.
        </p>
      ) : null}

      <FleetFilterChipsBar chips={activeChips} />
    </div>
  );
}
