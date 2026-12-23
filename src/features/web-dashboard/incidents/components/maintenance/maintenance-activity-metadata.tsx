'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { MaintenanceActivity } from '@/types/maintenance';
import { INCIDENT_ROUTES } from '../../lib/incident-constants';
import { formatUtcTimestamp } from '../../lib/incident-formatters';

export function MaintenanceActivityMetadata({
  activity,
}: {
  activity: MaintenanceActivity;
}) {
  return (
    <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface-1 p-4 text-xs">
      <div>
        <dt className="text-muted-foreground">Flow 04 Ticket</dt>
        <dd className="mt-0.5 font-mono">
          <Link
            href={INCIDENT_ROUTES.ticketDetail(activity.ticket_id)}
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            <span>#{activity.ticket_id}</span>
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Linked Incident</dt>
        <dd className="mt-0.5 font-mono">
          {activity.incident_id ? (
            <Link
              href={INCIDENT_ROUTES.detail(activity.incident_id)}
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              <span>{activity.incident_id}</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <span className="text-muted-foreground">Manual Ticket</span>
          )}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Asset Lock</dt>
        <dd className="mt-0.5 font-mono text-foreground">
          {activity.requires_asset_lock ? 'Enabled' : 'Off'}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Assigned To</dt>
        <dd className="mt-0.5 font-mono text-foreground">
          {activity.assigned_to ?? '—'}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Created</dt>
        <dd className="mt-0.5 font-mono tabular-nums text-foreground">
          {formatUtcTimestamp(activity.created_at)}
          {activity.created_by ? ` · ${activity.created_by}` : ''}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Updated</dt>
        <dd className="mt-0.5 font-mono tabular-nums text-foreground">
          {formatUtcTimestamp(activity.updated_at)}
        </dd>
      </div>
      {activity.started_at ? (
        <div>
          <dt className="text-muted-foreground">Started</dt>
          <dd className="mt-0.5 font-mono tabular-nums text-foreground">
            {formatUtcTimestamp(activity.started_at)}
            {activity.started_by ? ` · ${activity.started_by}` : ''}
          </dd>
        </div>
      ) : null}
      {activity.completed_at ? (
        <div>
          <dt className="text-muted-foreground">Completed</dt>
          <dd className="mt-0.5 font-mono tabular-nums text-foreground">
            {formatUtcTimestamp(activity.completed_at)}
            {activity.completed_by ? ` · ${activity.completed_by}` : ''}
          </dd>
        </div>
      ) : null}
      {activity.description ? (
        <div className="col-span-2">
          <dt className="text-muted-foreground">Description</dt>
          <dd className="mt-0.5 whitespace-pre-wrap text-foreground">
            {activity.description}
          </dd>
        </div>
      ) : null}
      {activity.outcome_note ? (
        <div className="col-span-2">
          <dt className="text-muted-foreground">Outcome Note</dt>
          <dd className="mt-0.5 whitespace-pre-wrap text-foreground">
            {activity.outcome_note}
          </dd>
        </div>
      ) : null}
      {activity.abort_reason ? (
        <div className="col-span-2">
          <dt className="text-critical">Abort Reason</dt>
          <dd className="mt-0.5 whitespace-pre-wrap text-critical">
            {activity.abort_reason}
          </dd>
        </div>
      ) : null}
      {activity.cancel_reason ? (
        <div className="col-span-2">
          <dt className="text-muted-foreground">Cancel Reason</dt>
          <dd className="mt-0.5 whitespace-pre-wrap text-foreground">
            {activity.cancel_reason}
          </dd>
        </div>
      ) : null}
      <div className="col-span-2">
        <dt className="text-muted-foreground">Affected Asset IDs</dt>
        <dd className="mt-1 flex flex-wrap gap-1.5 font-mono">
          {activity.asset_ids.length === 0 ? (
            <span className="text-muted-foreground">None</span>
          ) : (
            activity.asset_ids.map((id) => (
              <span
                key={id}
                className="rounded border border-border bg-surface-2 px-2 py-0.5 text-foreground"
              >
                {id}
              </span>
            ))
          )}
        </dd>
      </div>
    </dl>
  );
}
