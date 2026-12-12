'use client';

import { useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useFleetRevisionListQuery,
  useFleetRevisionQuery,
} from '@/hooks/fleet/use-fleet-config-queries';
import { useRollbackFleetAssignmentMutation } from '@/hooks/fleet/use-fleet-rollout-mutations';
import { queryKeys } from '@/lib/react-query/query-keys';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { fleetConfigService } from '@/services/fleet-config/fleet-config-service';
import type { FleetRevisionSummary } from '@/types/fleet-config';
import type { FleetRollbackCandidate } from '../../lib/fleet-rollback-candidates';
import { FLEET_DEFAULT_STALE_TIME_MS } from '../../lib/fleet-constants';
import {
  FLEET_REVISION_PICKER_LIMIT,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { createFleetIdempotencyKey } from '../../lib/fleet-utils';
import { FleetYamlDiffViewer } from '../shared/fleet-yaml-diff-viewer';

interface AgentRollbackModalProps {
  agentId: string;
  currentRevisionId?: string;
  candidates: readonly FleetRollbackCandidate[];
  initialTargetRevisionId?: string;
  onClose: () => void;
}

function formatCandidateOptionLabel(
  candidate: FleetRollbackCandidate,
  meta?: FleetRevisionSummary
): string {
  const roleLabel = candidate.isPrevious ? 'Previous' : candidate.source;
  const revShort = `${candidate.revisionId.slice(0, 8)}…`;
  const detail =
    meta?.description?.trim() ||
    (meta?.sha256 ? `sha256:${meta.sha256.slice(0, 10)}` : null) ||
    candidate.hashPreview;
  const timestamp = candidate.timestamp ?? meta?.created_at;

  const parts = [roleLabel, revShort, detail].filter(Boolean);
  const base = parts.join(' · ');
  return timestamp ? `${base} (${formatFleetTimestamp(timestamp)})` : base;
}

export function AgentRollbackModal({
  agentId,
  currentRevisionId,
  candidates,
  initialTargetRevisionId,
  onClose,
}: AgentRollbackModalProps) {
  const effectiveCandidates = useMemo(() => {
    const cleanCurrent = currentRevisionId?.trim();
    const list = candidates.filter((item) => item.revisionId !== cleanCurrent);
    if (
      initialTargetRevisionId &&
      initialTargetRevisionId !== cleanCurrent &&
      !list.some((item) => item.revisionId === initialTargetRevisionId)
    ) {
      return [
        {
          revisionId: initialTargetRevisionId,
          isPrevious: false,
          source: 'SELECTED',
        },
        ...list,
      ];
    }
    return list;
  }, [candidates, currentRevisionId, initialTargetRevisionId]);

  const [targetRevisionId, setTargetRevisionId] = useState(
    initialTargetRevisionId ?? effectiveCandidates[0]?.revisionId ?? ''
  );

  // Used strictly as a metadata lookup map to label history candidates; never adds external revisions.
  const revisionsQuery = useFleetRevisionListQuery({
    limit: FLEET_REVISION_PICKER_LIMIT,
  });
  const rollbackMutation = useRollbackFleetAssignmentMutation();

  const missingMetaIds = useMemo(() => {
    const pageIds = new Set(
      (revisionsQuery.data?.data ?? []).map((rev) => rev.revision_id)
    );
    return effectiveCandidates
      .map((item) => item.revisionId)
      .filter((id) => !pageIds.has(id));
  }, [effectiveCandidates, revisionsQuery.data?.data]);

  const extraMetaQueries = useQueries({
    queries: missingMetaIds.map((id) => ({
      queryKey: queryKeys.fleetConfig.revisions.detail(id),
      queryFn: () => fleetConfigService.getRevision(id),
      staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    })),
  });

  const revisionMetaById = useMemo(() => {
    const map = new Map<string, FleetRevisionSummary>();
    for (const rev of revisionsQuery.data?.data ?? []) {
      map.set(rev.revision_id, rev);
    }
    for (const query of extraMetaQueries) {
      const rev = query.data?.data;
      if (rev) {
        map.set(rev.revision_id, rev);
      }
    }
    return map;
  }, [extraMetaQueries, revisionsQuery.data?.data]);

  const selectedTargetId = effectiveCandidates.some(
    (item) => item.revisionId === targetRevisionId
  )
    ? targetRevisionId
    : (effectiveCandidates[0]?.revisionId ?? '');

  const canDiff = Boolean(
    currentRevisionId &&
    selectedTargetId &&
    currentRevisionId !== selectedTargetId
  );

  const currentRevisionQuery = useFleetRevisionQuery(
    currentRevisionId ?? '',
    canDiff
  );
  const targetRevisionQuery = useFleetRevisionQuery(selectedTargetId, canDiff);

  function handleConfirm() {
    if (!selectedTargetId) {
      return;
    }
    rollbackMutation.mutate(
      {
        agentId,
        payload: { target_revision_id: selectedTargetId },
        idempotencyKey: createFleetIdempotencyKey(),
      },
      {
        onSuccess: () => onClose(),
      }
    );
  }

  const errorMessage = rollbackMutation.isError
    ? isApiError(rollbackMutation.error)
      ? rollbackMutation.error.message
      : 'Rollback request failed.'
    : null;

  return (
    <ModalLayout
      title="Rollback Config Revision"
      maxWidth="max-w-3xl"
      isPending={rollbackMutation.isPending}
      onClose={onClose}
    >
      <div className="custom-scrollbar space-y-4 overflow-y-auto p-6">
        <div className="flex items-start gap-2.5 rounded-lg border border-amber/40 bg-amber/10 p-3 text-xs text-amber">
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            Rolling back immediately pushes the selected immutable revision via
            OpAMP and places this agent under <code>MANUAL</code> ownership
            lock.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="rollback-target-revision"
            className="block text-xs font-semibold text-foreground"
          >
            Target Revision (Agent History)
          </label>
          {effectiveCandidates.length === 0 ? (
            <div className="rounded-md border border-dashed border-border bg-background px-3.5 py-3 text-xs text-muted-foreground">
              No previous revisions have been assigned to this agent yet. Use{' '}
              <span className="font-medium text-foreground">
                Assign Revision
              </span>{' '}
              to push a different configuration.
            </div>
          ) : (
            <select
              id="rollback-target-revision"
              value={selectedTargetId}
              onChange={(event) => {
                setTargetRevisionId(event.target.value);
                rollbackMutation.reset();
              }}
              className="h-9 w-full cursor-pointer rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {effectiveCandidates.map((candidate) => (
                <option key={candidate.revisionId} value={candidate.revisionId}>
                  {formatCandidateOptionLabel(
                    candidate,
                    revisionMetaById.get(candidate.revisionId)
                  )}
                </option>
              ))}
            </select>
          )}
        </div>

        {canDiff && currentRevisionId ? (
          currentRevisionQuery.isLoading || targetRevisionQuery.isLoading ? (
            <div className="rounded-lg border border-border bg-background p-4 text-xs text-muted-foreground">
              Loading rollback comparison…
            </div>
          ) : (
            <FleetYamlDiffViewer
              previousYaml={currentRevisionQuery.data?.data.raw_yaml ?? ''}
              currentYaml={targetRevisionQuery.data?.data.raw_yaml ?? ''}
              previousRevisionId={currentRevisionId}
              currentRevisionId={selectedTargetId}
              previousLabel={`Current ${currentRevisionId.slice(0, 8)}`}
              currentLabel={`Target ${selectedTargetId.slice(0, 8)}`}
              maxHeightClass="max-h-56"
            />
          )
        ) : null}

        {errorMessage ? (
          <p
            role="alert"
            className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
          >
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={rollbackMutation.isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedTargetId || rollbackMutation.isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-amber px-4 text-xs font-semibold text-amber-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            {rollbackMutation.isPending ? 'Rolling back…' : 'Confirm Rollback'}
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
