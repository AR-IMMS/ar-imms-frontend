'use client';

import { useMemo, useState } from 'react';
import { ScrollText, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { DetailSection } from '@/components/common/detail-section';
import { FLEET_DIAGNOSTICS_MAX_LOG_LINES } from '../../lib/fleet-constants';
import {
  filterDiagnosticLogs,
  type DiagnosticsLogLevel,
} from '../../lib/fleet-diagnostics-utils';
import { FLEET_DIAGNOSTICS_LINE_OPTIONS } from '../../lib/fleet-ui-constants';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';

interface AgentDiagnosticsLogsSectionProps {
  agentId: string;
  rawLogs: string[];
  componentIds: string[];
  redacted?: boolean;
  truncated?: boolean;
  maxLogLines: number;
  onChangeMaxLogLines: (_lines: number) => void;
  selectedComponent: string;
  onChangeSelectedComponent: (_comp: string) => void;
  conflictMessage: string | null;
}

export function AgentDiagnosticsLogsSection({
  agentId,
  rawLogs,
  componentIds,
  redacted,
  truncated,
  maxLogLines,
  onChangeMaxLogLines,
  selectedComponent,
  onChangeSelectedComponent,
  conflictMessage,
}: AgentDiagnosticsLogsSectionProps) {
  const [logSearch, setLogSearch] = useState('');
  const [level, setLevel] = useState<DiagnosticsLogLevel>('ALL');

  const filteredLines = useMemo(
    () =>
      filterDiagnosticLogs(rawLogs, {
        search: logSearch,
        component: selectedComponent,
        level,
      }),
    [level, logSearch, rawLogs, selectedComponent]
  );

  const isFiltered = Boolean(
    logSearch.trim() || selectedComponent.trim() || level !== 'ALL'
  );

  return (
    <DetailSection
      title="Error Logs"
      count={rawLogs.length}
      icon={<ScrollText className="size-3.5 text-primary" strokeWidth={1.8} />}
    >
      {conflictMessage ? (
        <div className="p-3.5 text-xs text-muted-foreground">
          Collector error logs cannot be captured until this agent is online and
          supports OpAMP snapshot/diagnostics capabilities.
        </div>
      ) : (
        <div className="space-y-3 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2 text-muted-foreground">
            <span className="flex flex-wrap items-center gap-1.5">
              {redacted === false ? (
                <ShieldAlert
                  className="size-3.5 text-amber"
                  aria-hidden="true"
                />
              ) : (
                <ShieldCheck
                  className="size-3.5 text-neon-green"
                  aria-hidden="true"
                />
              )}
              <span>
                Bounded (≤ {FLEET_DIAGNOSTICS_MAX_LOG_LINES} lines) ·{' '}
                {redacted !== false
                  ? 'Sensitive secrets redacted'
                  : 'Redaction inactive'}
              </span>
              {truncated ? (
                <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-mono text-amber">
                  Truncated
                </span>
              ) : null}
            </span>

            <select
              aria-label="Maximum log lines"
              value={maxLogLines}
              onChange={(event) =>
                onChangeMaxLogLines(Number(event.target.value))
              }
              className="h-7 cursor-pointer rounded border border-input bg-surface-1 px-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {FLEET_DIAGNOSTICS_LINE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} lines
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: 'ERROR', label: 'Error' },
                  { id: 'WARN', label: 'Warn' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLevel(tab.id)}
                  className={`h-7 cursor-pointer rounded border px-2.5 font-mono font-medium transition-colors ${
                    level === tab.id
                      ? 'border-primary/40 bg-primary/10 text-primary'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {componentIds.length > 0 ? (
              <select
                aria-label="Filter logs by component"
                value={selectedComponent}
                onChange={(event) =>
                  onChangeSelectedComponent(event.target.value)
                }
                className="h-7 cursor-pointer rounded border border-input bg-background px-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">All components</option>
                {componentIds.map((comp) => (
                  <option key={comp} value={comp}>
                    {comp}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          <div className="relative">
            <input
              type="search"
              aria-label="Filter error logs"
              placeholder="Filter captured log lines…"
              value={logSearch}
              onChange={(event) => setLogSearch(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background pr-8 pl-3 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {logSearch ? (
              <button
                type="button"
                onClick={() => setLogSearch('')}
                aria-label="Clear log filter"
                className="absolute top-1/2 right-2 inline-flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {isFiltered ? (
            <div className="flex items-center justify-between font-mono text-muted-foreground">
              <span className="tabular-nums">
                Showing {filteredLines.length} / {rawLogs.length} lines
              </span>
              <button
                type="button"
                onClick={() => {
                  setLogSearch('');
                  setLevel('ALL');
                  onChangeSelectedComponent('');
                }}
                className="cursor-pointer text-primary hover:underline"
              >
                Reset log filters
              </button>
            </div>
          ) : null}

          <FleetCodeViewer
            title="Collector Error Logs"
            content={filteredLines.join('\n')}
            downloadFilename={`agent-${agentId.slice(0, 8)}-error-logs.log`}
            emptyLabel="No error logs recorded."
            maxHeightClass="max-h-64"
          />
        </div>
      )}
    </DetailSection>
  );
}
