'use client';

import { useEffect, useId } from 'react';
import {
  ArrowUpRight,
  FileJson,
  GitCompare,
  Info,
  ScrollText,
  X,
} from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import type { FleetAuditEvent } from '@/types/fleet-rollout';
import {
  extractAuditContextIds,
  extractAuditResource,
  normalizeAuditActor,
  normalizeAuditChanges,
} from '../../lib/fleet-audit-utils';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';

interface AuditDetailDrawerProps {
  event: FleetAuditEvent;
  onClose: () => void;
  onNavigateResource: (
    _target: 'configurations' | 'deployments' | 'policies' | 'inventory',
    _id: string
  ) => void;
}

export function AuditDetailDrawer({
  event,
  onClose,
  onNavigateResource,
}: AuditDetailDrawerProps) {
  const headingId = useId();
  const actor = normalizeAuditActor(event.actor);
  const resource = extractAuditResource(event);
  const changeRows = normalizeAuditChanges(event.changes);
  const { requestId, traceId } = extractAuditContextIds(event.context);
  const serialized = JSON.stringify(event, null, 2);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/45 light:bg-slate-900/25"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="fixed inset-y-0 right-0 z-40 flex w-full flex-col border-l border-border bg-background shadow-xl md:w-[45vw] md:min-w-[460px] md:max-w-[780px]"
      >
        <header className="shrink-0 space-y-2 border-b border-border bg-surface-1 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-xs font-semibold uppercase text-primary">
                  <ScrollText className="size-3" aria-hidden="true" />
                  Audit Event
                </span>
                {event.event_schema_version !== undefined ? (
                  <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                    v{String(event.event_schema_version)}
                  </span>
                ) : null}
              </div>

              <h2
                id={headingId}
                className="truncate font-mono text-base font-semibold text-foreground"
              >
                {event.action ?? event.event_type ?? 'Audit Event'}
              </h2>

              {event.event_id ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">ID</span>
                  <CopyableUserId value={event.event_id} />
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close audit detail drawer"
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <DetailSection
            title="Event Metadata"
            icon={<Info className="size-3.5 text-primary" strokeWidth={1.8} />}
          >
            <dl className="divide-y divide-border text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
                <dt className="text-muted-foreground">Event Type</dt>
                <dd className="font-mono text-foreground">
                  {event.event_type ?? '—'}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
                <dt className="text-muted-foreground">Occurred At</dt>
                <dd className="font-mono tabular-nums text-foreground">
                  {formatFleetTimestamp(event.occurred_at)}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
                <dt className="text-muted-foreground">Recorded At</dt>
                <dd className="font-mono tabular-nums text-foreground">
                  {formatFleetTimestamp(event.recorded_at)}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
                <dt className="text-muted-foreground">Actor</dt>
                <dd>
                  {actor.kind === 'user' ? (
                    <FleetActorIdentity actorId={actor.id} />
                  ) : (
                    <span className="font-mono text-foreground">
                      {actor.kind}: {actor.id}
                    </span>
                  )}
                </dd>
              </div>
              {resource ? (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
                  <dt className="text-muted-foreground">
                    Resource ({resource.type})
                  </dt>
                  <dd className="flex items-center gap-1.5">
                    {resource.id ? (
                      <CopyableUserId value={resource.id} />
                    ) : (
                      <span className="font-mono text-muted-foreground">—</span>
                    )}
                    {resource.routeTarget && resource.id ? (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateResource(resource.routeTarget!, resource.id)
                        }
                        title={`Open in ${resource.routeTarget}`}
                        aria-label={`Open ${resource.type}`}
                        className="inline-flex size-6 cursor-pointer items-center justify-center rounded border border-border bg-surface-2 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </dd>
                </div>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
                <dt className="text-muted-foreground">Request ID</dt>
                <dd>
                  {requestId ? (
                    <CopyableUserId value={requestId} />
                  ) : (
                    <span className="font-mono text-muted-foreground">—</span>
                  )}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
                <dt className="text-muted-foreground">Trace ID</dt>
                <dd>
                  {traceId ? (
                    <CopyableUserId value={traceId} />
                  ) : (
                    <span className="font-mono text-muted-foreground">—</span>
                  )}
                </dd>
              </div>
            </dl>
          </DetailSection>

          {changeRows.length > 0 ? (
            <DetailSection
              title="Recorded Changes"
              count={changeRows.length}
              icon={
                <GitCompare
                  className="size-3.5 text-primary"
                  strokeWidth={1.8}
                />
              }
            >
              <div className="divide-y divide-border text-xs">
                {changeRows.map((row, idx) => (
                  <div
                    key={`${row.field}-${idx}`}
                    className="space-y-1 px-3.5 py-2.5"
                  >
                    <div className="font-mono font-semibold text-foreground">
                      {row.field}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 font-mono sm:grid-cols-2">
                      <div className="rounded border border-border bg-background px-2 py-1 break-all text-muted-foreground">
                        <span className="mr-1.5 uppercase">Before:</span>
                        {row.beforeText}
                      </div>
                      <div className="rounded border border-border bg-background px-2 py-1 break-all text-foreground">
                        <span className="mr-1.5 text-muted-foreground uppercase">
                          After:
                        </span>
                        {row.afterText}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </DetailSection>
          ) : null}

          <DetailSection
            title="Redacted JSON Payload"
            icon={
              <FileJson className="size-3.5 text-primary" strokeWidth={1.8} />
            }
          >
            <FleetCodeViewer
              embedded
              title="Audit Event JSON"
              content={serialized}
              downloadFilename={`fleet-audit-${event.event_id ?? 'event'}.json`}
              maxHeightClass="max-h-72"
            />
          </DetailSection>
        </div>
      </aside>
    </>
  );
}
