'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import Stat from '@/components/common/stat';
import { useFleetAgentDiagnosticsQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { FLEET_DIAGNOSTICS_DEFAULT_LOG_LINES } from '../../lib/fleet-constants';
import {
  formatCollectorUptime,
  getDiagnosticsConflictMessage,
} from '../../lib/fleet-diagnostics-utils';
import {
  FLEET_DIAGNOSTICS_TIMEOUT_OPTIONS,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { AgentActivitySection } from './agent-activity-section';
import { AgentDiagnosticsHealthSection } from './agent-diagnostics-health-section';
import { AgentDiagnosticsLogsSection } from './agent-diagnostics-logs-section';

const EMPTY_LOGS: string[] = [];

export function AgentDiagnosticsTab({ agentId }: { agentId: string }) {
  const [maxLogLines, setMaxLogLines] = useState<number>(
    FLEET_DIAGNOSTICS_DEFAULT_LOG_LINES
  );
  const [timeoutMs, setTimeoutMs] = useState<number>(
    FLEET_DIAGNOSTICS_TIMEOUT_OPTIONS[0]
  );
  const [selectedComponentLog, setSelectedComponentLog] = useState('');

  const diagnosticsQuery = useFleetAgentDiagnosticsQuery(agentId, {
    max_log_lines: maxLogLines,
    timeout_ms: timeoutMs,
  });

  const diagnostics = diagnosticsQuery.data?.data;
  const conflictMessage = diagnosticsQuery.isError
    ? getDiagnosticsConflictMessage(diagnosticsQuery.error)
    : null;
  const nonConflictError =
    diagnosticsQuery.isError && !conflictMessage
      ? diagnosticsQuery.error
      : null;

  const componentsHealth = useMemo(
    () => diagnostics?.components_health ?? [],
    [diagnostics?.components_health]
  );
  const rawLogs = diagnostics?.error_logs ?? EMPTY_LOGS;

  const componentIds = useMemo(
    () =>
      Array.from(
        new Set(
          componentsHealth
            .map((item) => item.component_id)
            .filter((id) => Boolean(id?.trim()))
        )
      ),
    [componentsHealth]
  );

  const healthyCount = useMemo(
    () => componentsHealth.filter((item) => item.healthy !== false).length,
    [componentsHealth]
  );

  const overallLabel = conflictMessage
    ? 'Unavailable'
    : diagnostics?.overall_healthy === true
      ? 'Healthy'
      : diagnostics?.overall_healthy === false
        ? 'Unhealthy'
        : '—';

  const overallTone = conflictMessage
    ? 'text-amber'
    : diagnostics?.overall_healthy === true
      ? 'text-neon-green'
      : diagnostics?.overall_healthy === false
        ? 'text-critical'
        : undefined;

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-muted-foreground">
            Live Collector Diagnostics
          </span>
          <div className="flex items-center gap-2">
            <select
              aria-label="Diagnostics timeout"
              value={timeoutMs}
              onChange={(event) => setTimeoutMs(Number(event.target.value))}
              className="h-7 cursor-pointer rounded border border-input bg-surface-1 px-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {FLEET_DIAGNOSTICS_TIMEOUT_OPTIONS.map((ms) => (
                <option key={ms} value={ms}>
                  {ms / 1000}s timeout
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void diagnosticsQuery.refetch()}
              disabled={diagnosticsQuery.isFetching}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-1 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <RefreshCw
                className={`size-3 ${diagnosticsQuery.isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Stat
            label="Overall Health"
            value={overallLabel}
            tone={overallTone}
          />
          <Stat
            label="Collector Uptime"
            value={formatCollectorUptime(
              diagnostics?.start_time_unix_nano,
              diagnostics?.captured_at
            )}
            mono
          />
          <Stat
            label="Healthy Components"
            value={
              componentsHealth.length > 0
                ? `${healthyCount}/${componentsHealth.length}`
                : '—'
            }
            mono
          />
          <Stat
            label="Captured At"
            value={formatFleetTimestamp(diagnostics?.captured_at)}
            mono
          />
        </div>

        {conflictMessage ? (
          <div
            role="note"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber/40 bg-amber/10 px-3.5 py-2.5 text-xs"
          >
            <div className="flex items-start gap-2 text-amber">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <div className="font-semibold">
                  Live diagnostics unavailable (409)
                </div>
                <div className="text-foreground">{conflictMessage}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void diagnosticsQuery.refetch()}
              disabled={diagnosticsQuery.isFetching}
              className="inline-flex h-7 cursor-pointer items-center rounded border border-amber/40 bg-surface-1 px-2.5 font-medium text-amber hover:bg-amber/15 disabled:opacity-50"
            >
              Retry
            </button>
          </div>
        ) : null}
      </div>

      <AgentDiagnosticsHealthSection
        componentsHealth={componentsHealth}
        overallHealthy={diagnostics?.overall_healthy}
        isLoading={diagnosticsQuery.isLoading}
        conflictMessage={conflictMessage}
        isError={Boolean(nonConflictError)}
        error={nonConflictError}
        isFetching={diagnosticsQuery.isFetching}
        onRetry={() => void diagnosticsQuery.refetch()}
        onFilterLogsByComponent={(comp) => setSelectedComponentLog(comp)}
      />

      <AgentDiagnosticsLogsSection
        agentId={agentId}
        rawLogs={rawLogs}
        componentIds={componentIds}
        redacted={diagnostics?.redacted}
        truncated={diagnostics?.truncated}
        maxLogLines={maxLogLines}
        onChangeMaxLogLines={setMaxLogLines}
        selectedComponent={selectedComponentLog}
        onChangeSelectedComponent={setSelectedComponentLog}
        conflictMessage={conflictMessage}
      />

      <AgentActivitySection agentId={agentId} />
    </div>
  );
}
