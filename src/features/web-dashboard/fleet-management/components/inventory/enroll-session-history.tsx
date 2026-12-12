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
    <div className="space-y-2">
      <div className="text-xs font-semibold text-foreground">
        Generated this session ({sessionInvitations.length})
      </div>
      <div className="custom-scrollbar max-h-36 space-y-1.5 overflow-y-auto pr-1">
        {sessionInvitations.map((item) => {
          const selected = activeInvitationId === item.invitation_id;
          return (
            <button
              key={item.invitation_id}
              type="button"
              onClick={() => onSelectInvitation(item.invitation_id)}
              className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                selected
                  ? 'border-primary/40 bg-primary/10 text-foreground'
                  : 'border-border bg-surface-2/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              <span className="truncate font-medium">
                {item.node_name ?? item.node_id}
              </span>
              <span className="shrink-0 font-mono tabular-nums">
                {formatFleetTimestamp(item.expires_at)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
