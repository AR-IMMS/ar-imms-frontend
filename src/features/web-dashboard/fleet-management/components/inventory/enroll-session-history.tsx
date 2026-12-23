'use client';

import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import type { SessionFleetInvitation } from '../../hooks/useFleetStore';

interface EnrollSessionHistoryProps {
  activeInvitationId?: string;
  sessionInvitations: SessionFleetInvitation[];
  onSelectInvitation: (_invitationId: string) => void;
}

export function EnrollSessionHistory({
  activeInvitationId,
  sessionInvitations,
  onSelectInvitation,
}: EnrollSessionHistoryProps) {
  if (sessionInvitations.length === 0) {
    return null;
  }

  return (
    <div className="custom-scrollbar max-h-36 space-y-1.5 overflow-y-auto pr-1">
      {sessionInvitations.map((item) => {
        const selected = activeInvitationId === item.invitation_id;
        const status = item.status ?? 'PENDING';
        const isRevoked = status === 'REVOKED' || status === 'CANCELLED';
        return (
          <button
            key={item.invitation_id}
            type="button"
            onClick={() => onSelectInvitation(item.invitation_id)}
            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              selected
                ? 'border-primary/40 bg-primary/10 text-foreground'
                : 'border-border bg-background text-muted-foreground hover:bg-surface-2 hover:text-foreground'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-medium">
                {item.node_name ?? item.node_id}
              </span>
              {item.target_agent_id ? (
                <span
                  title={`Pinned to agent ${item.target_agent_id}`}
                  className="shrink-0 rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                >
                  Pinned
                </span>
              ) : null}
            </div>
            <span className="flex shrink-0 items-center gap-2">
              <span
                className={`rounded border px-1.5 py-0.5 font-mono text-xs font-medium ${
                  isRevoked
                    ? 'border-critical/35 bg-critical/10 text-critical'
                    : 'border-border bg-surface-2 text-foreground'
                }`}
              >
                {status}
              </span>
              <span className="font-mono tabular-nums">
                {formatFleetTimestamp(item.expires_at)}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
