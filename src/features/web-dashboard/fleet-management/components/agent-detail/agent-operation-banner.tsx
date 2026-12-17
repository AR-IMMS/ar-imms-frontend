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
import type { ActiveFleetOperation } from '../../hooks/useFleetStore';
import { FleetOperationStatusBadge } from '../shared/fleet-status-badge';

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
  const upgrade = opQuery.data?.data.upgrade;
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

  const title =
    operation.type === 'BINARY_UPGRADE'
      ? `Collector Binary Upgrade (${upgrade?.target_version || 'target'})`
      : operation.type === 'RESTART'
        ? 'Native Collector Restart'
        : 'Asset Association Unlink';

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-2/80 px-5 py-2.5 text-xs"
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
          {upgrade?.package_status ? (
            <span className="rounded border border-border bg-surface-1 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              {upgrade.package_status}
            </span>
          ) : null}
          {upgrade?.rolled_back ? (
            <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-mono text-[11px] text-amber">
              ROLLED_BACK
            </span>
          ) : null}
          {!isTerminal ? (
            <span className="font-mono text-muted-foreground">Polling…</span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <span>Operation ID:</span>
          <CopyableUserId value={operation.operationId} />
        </div>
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
