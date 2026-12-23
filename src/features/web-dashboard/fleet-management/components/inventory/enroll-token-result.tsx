'use client';

import { useEffect, useState } from 'react';
import { Check, ChevronDown, Copy } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useCancelFleetInvitationMutation } from '@/hooks/fleet/use-fleet-inventory-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import {
  type SessionFleetInvitation,
  useFleetStore,
} from '../../hooks/useFleetStore';
import { EnrollCaSection } from './enroll-ca-section';
import { EnrollCommandBox } from './enroll-command-box';
import { EnrollSessionHistory } from './enroll-session-history';

interface EnrollTokenResultProps {
  activeInvitation: SessionFleetInvitation;
  sessionInvitations: SessionFleetInvitation[];
  defaultMode?: 'install' | 're-enroll';
  onSelectInvitation: (_invitationId: string) => void;
  onEnrollAnother?: () => void;
  onDone: () => void;
}

export function EnrollTokenResult({
  activeInvitation,
  sessionInvitations,
  defaultMode = 'install',
  onSelectInvitation,
  onEnrollAnother,
  onDone,
}: EnrollTokenResultProps) {
  const [copiedField, setCopiedField] = useState<'token' | 'cli' | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const updateSessionInvitationStatus = useFleetStore(
    (s) => s.updateSessionInvitationStatus
  );
  const cancelMutation = useCancelFleetInvitationMutation();

  useEffect(() => {
    if (!copiedField) return;
    const timer = window.setTimeout(() => setCopiedField(null), 1200);
    return () => window.clearTimeout(timer);
  }, [copiedField]);

  async function handleCopy(field: 'token' | 'cli', value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
    } catch {
      setCopiedField(null);
    }
  }

  const token = activeInvitation.invitation_token ?? '';
  const effectiveStatus = activeInvitation.status ?? 'PENDING';
  const isCancelled =
    effectiveStatus === 'REVOKED' || effectiveStatus === 'CANCELLED';
  const targetAgentId = activeInvitation.target_agent_id;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3.5">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-semibold text-foreground">
              {activeInvitation.node_name ?? activeInvitation.node_id}
            </span>
            <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-medium text-muted-foreground">
              {targetAgentId
                ? `TARGETED · ${targetAgentId.slice(0, 8)}`
                : 'ORDINARY'}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold ${
                isCancelled ? 'text-critical' : 'text-primary'
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  isCancelled ? 'bg-critical' : 'bg-primary'
                }`}
                aria-hidden="true"
              />
              {effectiveStatus}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Node</span>
            <CopyableUserId value={activeInvitation.node_id} size="xs" />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 text-xs">
          <span className="font-mono tabular-nums text-muted-foreground">
            Expires {formatFleetTimestamp(activeInvitation.expires_at)}
          </span>
          {!isCancelled ? (
            <button
              type="button"
              onClick={() =>
                cancelMutation.mutate(activeInvitation.invitation_id, {
                  onSuccess: () => {
                    updateSessionInvitationStatus(
                      activeInvitation.invitation_id,
                      'CANCELLED'
                    );
                  },
                })
              }
              disabled={cancelMutation.isPending}
              className="inline-flex h-7 cursor-pointer items-center rounded px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-critical/10 hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              {cancelMutation.isPending ? 'Cancelling…' : 'Cancel token'}
            </button>
          ) : null}
        </div>
      </div>

      {cancelMutation.isError ? (
        <p
          role="alert"
          className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
        >
          {isApiError(cancelMutation.error)
            ? cancelMutation.error.message
            : 'Unable to cancel invitation.'}
        </p>
      ) : null}

      {token && !isCancelled ? (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-foreground">
                Invitation token
              </span>
              <span className="text-muted-foreground">
                Single-use · visible this session only
              </span>
            </div>
            <div className="flex items-center overflow-hidden rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
              <input
                type="text"
                readOnly
                aria-label="Generated invitation token"
                value={token}
                className="h-9 min-w-0 flex-1 bg-transparent px-3 font-mono text-xs text-foreground focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleCopy('token', token)}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 border-l border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none"
              >
                {copiedField === 'token' ? (
                  <>
                    <Check
                      className="size-3.5 text-neon-green"
                      aria-hidden="true"
                    />
                    <span className="text-neon-green">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <EnrollCommandBox
            token={token}
            defaultTab={defaultMode === 're-enroll' ? 'reenroll' : 'linux'}
            copiedField={copiedField}
            onCopy={(field, value) => void handleCopy(field, value)}
          />
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background px-4 py-3 text-xs text-muted-foreground">
          <span>
            Invitation token is unavailable while status is{' '}
            <span className="font-mono font-semibold text-foreground">
              {effectiveStatus}
            </span>
            .
          </span>
          <CopyableUserId value={activeInvitation.invitation_id} size="xs" />
        </div>
      )}

      <div className="space-y-3 border-t border-border pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <EnrollCaSection />
          {sessionInvitations.length > 1 ? (
            <button
              type="button"
              aria-expanded={historyOpen}
              onClick={() => setHistoryOpen((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="tabular-nums">
                Session history ({sessionInvitations.length})
              </span>
              <ChevronDown
                className={`size-3.5 transition-transform ${historyOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
          ) : null}
        </div>

        {historyOpen && sessionInvitations.length > 1 ? (
          <EnrollSessionHistory
            activeInvitationId={activeInvitation.invitation_id}
            sessionInvitations={sessionInvitations}
            onSelectInvitation={onSelectInvitation}
          />
        ) : null}

        <div className="flex items-center justify-end gap-2">
          {onEnrollAnother ? (
            <button
              type="button"
              onClick={onEnrollAnother}
              className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Enroll another
            </button>
          ) : null}
          <button
            type="button"
            onClick={onDone}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
