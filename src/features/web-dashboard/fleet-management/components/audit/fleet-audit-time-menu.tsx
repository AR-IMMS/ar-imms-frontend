'use client';

import { CalendarClock, ChevronDown } from 'lucide-react';
import { computeAuditPresetRange } from '../../lib/fleet-audit-utils';
import { FLEET_AUDIT_TIME_PRESETS } from '../../lib/fleet-ui-constants';

interface FleetAuditTimeMenuProps {
  fromLocal: string;
  toLocal: string;
  isOpen: boolean;
  onToggleOpen: () => void;
  onChangeRange: (_fromLocal: string, _toLocal: string) => void;
  onClose: () => void;
}

export function FleetAuditTimeMenu({
  fromLocal,
  toLocal,
  isOpen,
  onToggleOpen,
  onChangeRange,
  onClose,
}: FleetAuditTimeMenuProps) {
  const isActive = Boolean(fromLocal || toLocal);

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label="Filter by time range"
        onClick={onToggleOpen}
        className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          isActive
            ? 'border-primary/40 bg-primary/10 text-primary'
            : 'border-border bg-surface-1 text-muted-foreground hover:border-primary/40 hover:bg-surface-2 hover:text-foreground'
        }`}
      >
        <CalendarClock className="size-3.5 shrink-0" aria-hidden="true" />
        <span>Time Range:</span>
        <span className={isActive ? 'text-primary' : 'text-foreground'}>
          {isActive ? 'Custom' : 'All'}
        </span>
        <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
      </button>

      {isOpen ? (
        <div className="absolute right-0 top-full z-20 mt-1.5 w-72 space-y-3 rounded-lg border border-border bg-popover p-3.5 text-xs shadow-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-foreground">Time Window</span>
            <span className="font-mono text-xs text-muted-foreground">
              Local → UTC
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FLEET_AUDIT_TIME_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  const range = computeAuditPresetRange(preset.hours);
                  onChangeRange(range.fromLocal, range.toLocal);
                  onClose();
                }}
                className="cursor-pointer rounded border border-border bg-surface-2 px-2 py-1 font-mono text-foreground hover:border-primary/50 hover:text-primary"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <label className="block space-y-1">
              <span className="text-muted-foreground">From</span>
              <input
                type="datetime-local"
                aria-label="Audit from timestamp"
                value={fromLocal}
                onChange={(event) => onChangeRange(event.target.value, toLocal)}
                className="h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-muted-foreground">To</span>
              <input
                type="datetime-local"
                aria-label="Audit to timestamp"
                value={toLocal}
                onChange={(event) =>
                  onChangeRange(fromLocal, event.target.value)
                }
                className="h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          </div>

          <div className="flex justify-between border-t border-border pt-2">
            <button
              type="button"
              onClick={() => {
                onChangeRange('', '');
                onClose();
              }}
              className="cursor-pointer text-muted-foreground hover:text-foreground"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer font-semibold text-primary hover:underline"
            >
              Done
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
