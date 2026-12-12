'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Copy, RefreshCw, Terminal } from 'lucide-react';
import { useSynchronizeFleetInvitationMutation } from '@/hooks/fleet/use-fleet-inventory-mutations';
import { useFleetInvitationQuery } from '@/hooks/fleet/use-fleet-inventory-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetAgentOs } from '@/types/fleet-inventory';
import {
  buildEnrollCliCommand,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import type { SessionFleetInvitation } from '../../hooks/useFleetStore';
import { EnrollSessionHistory } from './enroll-session-history';

interface EnrollTokenResultProps {
  activeInvitation: SessionFleetInvitation | null;
  sessionInvitations: SessionFleetInvitation[];
  onSelectInvitation: (_invitationId: string) => void;
}

export function EnrollTokenResult({
  activeInvitation,
  sessionInvitations,
  onSelectInvitation,
}: EnrollTokenResultProps) {
  const [osTab, setOsTab] = useState<FleetAgentOs>('linux');
  const [copiedField, setCopiedField] = useState<'token' | 'cli' | null>(null);

  const invitationStatusQuery = useFleetInvitationQuery(
    activeInvitation?.invitation_id ?? '',
    false
  );
  const synchronizeMutation = useSynchronizeFleetInvitationMutation();

  useEffect(() => {
    if (!copiedField) {
      return;
    }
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

  const token = activeInvitation?.invitation_token ?? '';
  const cliCommand = token
    ? buildEnrollCliCommand(osTab, token, activeInvitation?.target_agent_id)
    : '';
  const progressData = invitationStatusQuery.data?.data;
  const syncData = synchronizeMutation.data?.data;
  const effectiveStatus =
    syncData?.status ??
    progressData?.status ??
    activeInvitation?.status ??
    null;
  const effectiveAgentId = syncData?.agent_id ?? progressData?.agent_id ?? null;
  const effectiveAssocId =
    syncData?.asset_association_id ??
    progressData?.asset_association_id ??
    null;

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-lg border border-amber/40 bg-amber/10 p-3 text-xs text-amber">
        <AlertTriangle
          className="mt-0.5 size-4 shrink-0"
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          Invitation tokens are single-use and shown only in this browser
          session. Copy the token or command before closing the workspace.
        </p>
      </div>

      {activeInvitation ? (
        <div className="space-y-3 rounded-lg border border-border bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-foreground">
              Invitation Token
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono tabular-nums text-muted-foreground">
                Expires {formatFleetTimestamp(activeInvitation.expires_at)}
              </span>
              <button
                type="button"
                onClick={() => {
                  synchronizeMutation.reset();
                  void invitationStatusQuery.refetch();
                }}
                disabled={invitationStatusQuery.isFetching}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-1 px-2 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                <RefreshCw
                  className={`size-3 ${invitationStatusQuery.isFetching ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Check Status</span>
              </button>
              {effectiveStatus === 'SYNC_PENDING' ? (
                <button
                  type="button"
                  onClick={() =>
                    synchronizeMutation.mutate(activeInvitation.invitation_id)
                  }
                  disabled={synchronizeMutation.isPending}
                  className="inline-flex h-7 cursor-pointer items-center rounded border border-primary/40 bg-primary/10 px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  {synchronizeMutation.isPending ? 'Syncing…' : 'Sync Now'}
                </button>
              ) : null}
            </div>
          </div>

          {invitationStatusQuery.isError || synchronizeMutation.isError ? (
            <p
              role="alert"
              className="rounded border border-critical/40 bg-critical/10 px-2.5 py-1.5 text-xs text-critical"
            >
              {synchronizeMutation.isError
                ? isApiError(synchronizeMutation.error)
                  ? synchronizeMutation.error.message
                  : 'Unable to synchronize invitation.'
                : isApiError(invitationStatusQuery.error)
                  ? invitationStatusQuery.error.message
                  : 'Unable to fetch invitation status.'}
            </p>
          ) : effectiveStatus || progressData ? (
            <div className="space-y-1.5 rounded border border-border bg-surface-1 px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-muted-foreground">
                  Enrollment progress:
                </span>
                <span className="font-mono font-semibold text-primary">
                  {effectiveStatus ?? 'PENDING'}
                </span>
              </div>
              {effectiveAgentId ? (
                <div className="font-mono text-muted-foreground">
                  Agent:{' '}
                  <span className="text-foreground">{effectiveAgentId}</span>
                </div>
              ) : null}
              {effectiveAssocId ? (
                <div className="font-mono text-muted-foreground">
                  Association:{' '}
                  <span className="text-foreground">{effectiveAssocId}</span>
                </div>
              ) : null}
            </div>
          ) : null}

          {token ? (
            <>
              <div className="space-y-2">
                <textarea
                  readOnly
                  rows={3}
                  aria-label="Generated invitation token"
                  value={token}
                  className="w-full resize-none rounded-md border border-input bg-surface-1 p-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleCopy('token', token)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {copiedField === 'token' ? (
                      <>
                        <Check
                          className="size-3.5 text-neon-green"
                          aria-hidden="true"
                        />
                        <span className="text-neon-green">Copied token</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" aria-hidden="true" />
                        <span>Copy token</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-2 border-t border-border pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Terminal
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <span>Install command</span>
                  </span>
                  <div
                    role="tablist"
                    aria-label="Target host operating system"
                    className="inline-flex rounded-md border border-border bg-surface-1 p-0.5"
                  >
                    {(['linux', 'windows'] as const).map((tab) => {
                      const active = osTab === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setOsTab(tab)}
                          className={`h-7 cursor-pointer rounded px-2.5 font-mono text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            active
                              ? 'bg-primary text-primary-foreground'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {tab === 'linux' ? 'Linux (bash)' : 'Windows (PS)'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <pre className="custom-scrollbar overflow-x-auto rounded-md border border-border bg-surface-1 p-3 font-mono text-xs text-foreground">
                  {cliCommand}
                </pre>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleCopy('cli', cliCommand)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {copiedField === 'cli' ? (
                      <>
                        <Check
                          className="size-3.5 text-neon-green"
                          aria-hidden="true"
                        />
                        <span className="text-neon-green">Copied command</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" aria-hidden="true" />
                        <span>Copy command</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <p className="rounded border border-border bg-surface-1 px-3 py-2 text-xs text-muted-foreground">
              Invitation token is omitted when status is{' '}
              <span className="font-mono text-foreground">
                {effectiveStatus ?? 'not pending'}
              </span>{' '}
              or expired. Operation ID:{' '}
              <span className="font-mono text-foreground">
                {activeInvitation.operation_id ??
                  activeInvitation.invitation_id}
              </span>
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border bg-background p-6 text-center text-xs leading-relaxed text-muted-foreground">
          Enter a target Node UUID on the left to generate a single-use G01
          enrollment token and CLI bootstrap command.
        </div>
      )}

      <EnrollSessionHistory
        activeInvitationId={activeInvitation?.invitation_id}
        sessionInvitations={sessionInvitations}
        onSelectInvitation={onSelectInvitation}
      />
    </div>
  );
}
