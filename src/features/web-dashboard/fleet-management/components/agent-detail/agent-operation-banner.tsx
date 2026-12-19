'use client';

import { useEffect, useRef } from 'react';
import { Activity, X } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useFleetOperationStatusQuery } from '@/hooks/fleet/use-fleet-inventory-queries';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import {
  formatOperationError,
  isFleetUnavailableError,
  isTerminalFleetOperationStatus,
} from '../../lib/fleet-utils';
import { FLEET_PACKAGE_STATUS_LABEL } from '../../lib/fleet-constants';
import { formatUnixNanoTimestamp } from '../../lib/fleet-diagnostics-utils';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import type { ActiveFleetOperation } from '../../hooks/useFleetStore';
import { FleetOperationStatusBadge } from '../shared/fleet-status-badge';

function formatRestartStartTime(value?: string | number | null): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  const str = String(value).trim();
  if (/^\d{15,}$/.test(str)) {
    return formatUnixNanoTimestamp(str);
  }
  return formatFleetTimestamp(str);
}

interface AgentOperationBannerProps {
  operation: ActiveFleetOperation;
  onDismiss: () => void;
}

export function AgentOperationBanner({
  operation,
  onDismiss,
}: AgentOperationBannerProps) {
  const opQuery = useFleetOperationStatusQuery(operation.operationId, true);
  const status = opQuery.data?.data.status;
  const errorMessage = formatOperationError(opQuery.data?.data.error);
  const isTerminal = isTerminalFleetOperationStatus(status);
  const invalidatedOpRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isTerminal || invalidatedOpRef.current === operation.operationId) {
      return;
    }

    invalidatedOpRef.current = operation.operationId;
    queryClient.invalidateQueries({
      queryKey: queryKeys.fleetInventory.agents.all,
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.fleetInventory.agents.summary,
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.fleetInventory.agents.detail(operation.agentId),
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.fleetInventory.agents.runtime(operation.agentId),
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.fleetInventory.assetAssociations.all,
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.fleetConfig.audit.all,
    });
  }, [isTerminal, operation.agentId, operation.operationId]);

  const previousStartTime = opQuery.data?.data.previous_start_time;
  const newStartTime = opQuery.data?.data.new_start_time;
  const upgrade = opQuery.data?.data.upgrade;
  const isBinaryUpgrade =
    opQuery.data?.data.type === 'BINARY_UPGRADE' ||
    operation.type === 'BINARY_UPGRADE';
  const title = isBinaryUpgrade
    ? `Binary Upgrade (${upgrade?.package_name ?? 'ar-imms-otelcol'})`
    : 'Native Collector Restart';
  const targetVersionDisplay =
    upgrade?.new_version ?? upgrade?.target_version ?? operation.targetVersion;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-2 px-5 py-2.5 text-xs"
    >
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Activity
            className="size-3.5 shrink-0 text-primary"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span className="font-semibold text-foreground">{title}</span>
          {status ? <FleetOperationStatusBadge status={status} /> : null}
          {isBinaryUpgrade && upgrade?.package_status ? (
            <span className="rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 font-mono text-xs text-primary">
              {FLEET_PACKAGE_STATUS_LABEL[upgrade.package_status] ??
                upgrade.package_status}
            </span>
          ) : null}
          {isBinaryUpgrade && upgrade?.rolled_back ? (
            <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-mono text-xs text-amber">
              Auto-Rolled Back
            </span>
          ) : null}
          {!isTerminal ? (
            <span className="font-mono text-muted-foreground">Polling…</span>
          ) : null}
        </div>
        {isBinaryUpgrade &&
        (upgrade?.previous_version || targetVersionDisplay) ? (
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums text-foreground">
            <span>Version:</span>
            <span>{upgrade?.previous_version ?? 'current'}</span>
            <span aria-hidden="true">→</span>
            <span className="font-semibold">{targetVersionDisplay ?? '—'}</span>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <span>Operation ID:</span>
          <CopyableUserId value={operation.operationId} />
        </div>
        {previousStartTime !== undefined || newStartTime !== undefined ? (
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums text-muted-foreground">
            <span>Prev start: {formatRestartStartTime(previousStartTime)}</span>
            <span>New start: {formatRestartStartTime(newStartTime)}</span>
          </div>
        ) : null}
        {errorMessage ? <p className="text-critical">{errorMessage}</p> : null}
        {opQuery.isError ? (
          <p className="text-critical">
            {isFleetUnavailableError(opQuery.error)
              ? 'Fleet upstream temporarily unavailable while polling operation.'
              : 'Unable to poll operation status.'}
          </p>
        ) : null}
      </div>

      {isTerminal || opQuery.isError ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss operation status"
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-1 px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-3.5" aria-hidden="true" />
          <span>Dismiss</span>
        </button>
      ) : null}
    </div>
  );
}
