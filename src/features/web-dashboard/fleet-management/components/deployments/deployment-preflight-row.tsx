'use client';

import { Loader2 } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import type { FleetAgent } from '@/types/fleet-inventory';
import { FLEET_MANAGED_BY_LABEL } from '../../lib/fleet-ui-constants';
import { AgentCompatibilityHeaderBadge } from '../agent-detail/agent-compatibility-card';
import {
  FleetConnectivityBadge,
  FleetOsBadge,
} from '../shared/fleet-status-badge';
import type { PreflightAgentEntry } from './hooks/use-deployment-preflight';

interface DeploymentPreflightRowProps {
  agentId: string;
  revisionId: string;
  entry: PreflightAgentEntry | undefined;
  agent: FleetAgent | undefined;
  isIncluded: boolean;
  onToggleInclude: (_agentId: string) => void;
  onRetryAgent: (_agentId: string) => void;
}

export function DeploymentPreflightRow({
  agentId,
  revisionId,
  entry,
  agent,
  isIncluded,
  onToggleInclude,
  onRetryAgent,
}: DeploymentPreflightRowProps) {
  const nodeName = agent?.node?.name;
  const isCurrent =
    entry?.assignment?.desired_revision_id === revisionId &&
    entry?.assignment?.state === 'EFFECTIVE';

  return (
    <tr className={!isIncluded ? 'bg-surface-2/40 opacity-65' : ''}>
      <td className="px-3 py-2">
        <div className="font-mono font-medium text-foreground">
          {nodeName ?? `Agent ${agentId.slice(0, 8)}`}
        </div>
        <CopyableUserId value={agentId} size="xs" />
      </td>

      <td className="px-3 py-2">
        {!entry || entry.status === 'pending' ? (
          <span className="inline-flex items-center gap-1.5 font-mono text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            Checking…
          </span>
        ) : entry.status === 'error' ? (
          <button
            type="button"
            title={entry.error}
            onClick={() => onRetryAgent(agentId)}
            className="inline-flex h-7 cursor-pointer items-center rounded border border-critical/40 bg-critical/10 px-2 font-medium text-critical hover:bg-critical/15"
          >
            Retry check
          </button>
        ) : (
          <div className="space-y-1">
            <AgentCompatibilityHeaderBadge
              result={entry.compatibility ?? null}
            />
            {entry.compatibility?.missing_env_vars &&
            entry.compatibility.missing_env_vars.length > 0 ? (
              <div className="font-mono text-[11px] text-critical">
                {entry.compatibility.missing_env_vars.map((key) => (
                  <div key={key}>agentctl env set {key}</div>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </td>

      <td className="px-3 py-2">
        {entry?.runtime ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <FleetConnectivityBadge
              connectivity={entry.runtime.live ? 'ONLINE' : 'OFFLINE'}
            />
            {entry.runtime.os ? <FleetOsBadge os={entry.runtime.os} /> : null}
            {entry.runtime.env ? (
              <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-muted-foreground">
                {entry.runtime.env}
              </span>
            ) : null}
          </div>
        ) : (
          <span className="font-mono text-muted-foreground">—</span>
        )}
      </td>

      <td className="px-3 py-2">
        {entry?.assignment ? (
          <div className="space-y-1">
            <span
              className={`inline-flex rounded border px-1.5 py-0.5 font-mono ${
                entry.assignment.managed_by === 'MANUAL'
                  ? 'border-amber/40 bg-amber/10 text-amber'
                  : 'border-border bg-surface-2 text-foreground'
              }`}
            >
              {FLEET_MANAGED_BY_LABEL[entry.assignment.managed_by]}
            </span>
            <div className="font-mono text-muted-foreground">
              {isCurrent
                ? 'Already current'
                : `Rev ${entry.assignment.desired_revision_id.slice(0, 8)}`}
            </div>
          </div>
        ) : (
          <span className="font-mono text-muted-foreground">Unassigned</span>
        )}
      </td>

      <td className="px-3 py-2 text-right">
        <button
          type="button"
          onClick={() => onToggleInclude(agentId)}
          className={`inline-flex h-7 cursor-pointer items-center rounded border px-2.5 font-mono font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            isIncluded
              ? 'border-neon-green/40 bg-neon-green/10 text-neon-green hover:bg-neon-green/15'
              : 'border-border bg-surface-1 text-muted-foreground hover:text-foreground'
          }`}
        >
          {isIncluded ? 'Included' : 'Skipped'}
        </button>
      </td>
    </tr>
  );
}
