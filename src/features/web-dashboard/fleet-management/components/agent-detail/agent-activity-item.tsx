'use client';

import { ChevronRight } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useAuth } from '@/hooks/auth/use-auth';
import { useIamUserByIdQuery } from '@/hooks/identity/use-identity-queries';
import { hasPermission } from '@/lib/auth/auth-permissions';
import type { FleetAuditEvent } from '@/types/fleet-rollout';
import { extractRevisionIdFromAuditEvent } from '../../lib/fleet-assignment-history';
import {
  FLEET_AUDIT_ACTION_TONE_STYLES,
  formatFleetAuditActor,
  getFleetAuditActionMeta,
} from '../../lib/fleet-audit-labels';
import {
  extractAuditContextIds,
  extractAuditResource,
  normalizeAuditActor,
  normalizeAuditChanges,
} from '../../lib/fleet-audit-utils';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { isFleetUuid } from '../shared/fleet-actor-identity';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';

interface AgentActivityItemProps {
  event: FleetAuditEvent;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export function AgentActivityItem({
  event,
  isExpanded,
  onToggleExpand,
}: AgentActivityItemProps) {
  const action = event.action ?? event.event_type ?? 'EVENT';
  const actionMeta = getFleetAuditActionMeta(action);
  const actor = normalizeAuditActor(event.actor);
  const { user } = useAuth();
  const canReadUsers = hasPermission(user, 'user:read');
  const isUserUuid = actor.kind === 'user' && isFleetUuid(actor.id);
  const userQuery = useIamUserByIdQuery(actor.id, isUserUuid && canReadUsers);
  const actorLabel = formatFleetAuditActor(actor, userQuery.data?.username);
  const resource = extractAuditResource(event);
  const revisionId = extractRevisionIdFromAuditEvent(event);
  const changeRows = normalizeAuditChanges(event.changes);
  const { requestId, traceId } = extractAuditContextIds(event.context);
  const createdAt = event.occurred_at ?? event.recorded_at;

  return (
    <div className="space-y-1 px-3 py-2.5">
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={onToggleExpand}
        className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span
            title={action}
            className={`rounded border px-2 py-0.5 text-xs font-semibold ${FLEET_AUDIT_ACTION_TONE_STYLES[actionMeta.tone]}`}
          >
            {actionMeta.label}
          </span>
          {changeRows.length > 0 ? (
            <span className="font-mono tabular-nums text-muted-foreground">
              {changeRows.length}{' '}
              {changeRows.length === 1 ? 'change' : 'changes'}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="font-mono tabular-nums text-muted-foreground">
            {formatFleetTimestamp(createdAt)}
          </span>
          <ChevronRight
            className={`size-4 text-muted-foreground transition-transform ${
              isExpanded ? 'rotate-90 text-primary' : ''
            }`}
            aria-hidden="true"
          />
        </div>
      </button>

      <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
        <span>Actor:</span>
        <span
          title={actor.id || undefined}
          className="font-medium text-foreground"
        >
          {actorLabel}
        </span>
      </div>

      {isExpanded ? (
        <div className="mt-2.5 space-y-2 border-t border-border pt-2.5">
          <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
            {event.event_id ? (
              <span className="inline-flex items-center gap-1">
                <span>Event:</span>
                <CopyableUserId value={event.event_id} size="xs" />
              </span>
            ) : null}
            {resource?.type ? (
              <span className="font-mono">Resource: {resource.type}</span>
            ) : null}
            {revisionId ? (
              <span className="inline-flex items-center gap-1">
                <span>Rev:</span>
                <CopyableUserId value={revisionId} size="xs" />
              </span>
            ) : null}
            {requestId ? (
              <span className="inline-flex items-center gap-1">
                <span>Req:</span>
                <CopyableUserId value={requestId} size="xs" />
              </span>
            ) : null}
            {traceId ? (
              <span className="inline-flex items-center gap-1">
                <span>Trace:</span>
                <CopyableUserId value={traceId} size="xs" />
              </span>
            ) : null}
          </div>

          {changeRows.length > 0 ? (
            <div className="space-y-1">
              {changeRows.map((row, rowIdx) => (
                <div
                  key={`${row.field}-${rowIdx}`}
                  className="rounded border border-border bg-surface-1 px-2.5 py-1.5 font-mono"
                >
                  <div className="font-semibold text-foreground">
                    {row.field}
                  </div>
                  <div className="break-all text-muted-foreground">
                    Before: {row.beforeText} → After:{' '}
                    <span className="text-foreground">{row.afterText}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <FleetCodeViewer
            embedded
            title="Event Payload"
            content={JSON.stringify(event, null, 2)}
            maxHeightClass="max-h-48"
          />
        </div>
      ) : null}
    </div>
  );
}
