'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import { useFleetRevisionQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { useAssignFleetRevisionMutation } from '@/hooks/fleet/use-fleet-rollout-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { useFleetRevisionPicker } from '../../hooks/useFleetRevisionPicker';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { createFleetIdempotencyKey } from '../../lib/fleet-utils';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';
import { FleetTableSkeleton } from '../shared/fleet-state-views';
import { FleetYamlDiffViewer } from '../shared/fleet-yaml-diff-viewer';
import { AgentCompatibilityCard } from './agent-compatibility-card';

interface AgentAssignModalProps {
  agentId: string;
  currentRevisionId?: string;
  onClose: () => void;
}

export function AgentAssignModal({
  agentId,
  currentRevisionId,
  onClose,
}: AgentAssignModalProps) {
  const [search, setSearch] = useState('');
  const [selectedRevisionId, setSelectedRevisionId] = useState(
    currentRevisionId ?? ''
  );
  const [previewMode, setPreviewMode] = useState<'yaml' | 'diff'>('yaml');

  const picker = useFleetRevisionPicker({
    search,
    selectedRevisionId,
  });
  const assignMutation = useAssignFleetRevisionMutation();

  const activeRevision = useMemo(
    () =>
      picker.revisions.find((rev) => rev.revision_id === selectedRevisionId) ??
      picker.filteredRevisions[0] ??
      null,
    [picker.filteredRevisions, picker.revisions, selectedRevisionId]
  );

  const activeRevisionDetailQuery = useFleetRevisionQuery(
    activeRevision?.revision_id ?? '',
    Boolean(activeRevision?.revision_id)
  );
  const canDiffCurrent = Boolean(
    currentRevisionId &&
    activeRevision &&
    activeRevision.revision_id !== currentRevisionId
  );
  const showDiff = canDiffCurrent && previewMode === 'diff';
  const currentRevisionQuery = useFleetRevisionQuery(
    currentRevisionId ?? '',
    showDiff
  );

  function handleAssign() {
    if (!activeRevision) {
      return;
    }
    assignMutation.mutate(
      {
        agentId,
        payload: { revision_id: activeRevision.revision_id },
        idempotencyKey: createFleetIdempotencyKey(),
      },
      {
        onSuccess: () => onClose(),
      }
    );
  }

  const errorMessage = assignMutation.isError
    ? isApiError(assignMutation.error)
      ? assignMutation.error.message
      : 'Failed to assign revision.'
    : null;

  return (
    <ModalLayout
      title="Assign Config Revision"
      maxWidth="max-w-5xl"
      isPending={assignMutation.isPending}
      onClose={onClose}
    >
      <div className="custom-scrollbar grid grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search validated revisions"
              placeholder="Filter by revision ID, SHA-256, or component…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background pl-8.5 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {picker.isLoading ? (
            <FleetTableSkeleton rows={4} />
          ) : picker.filteredRevisions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-background p-6 text-center text-xs text-muted-foreground">
              No validated revisions match your search.
            </div>
          ) : (
            <div className="custom-scrollbar max-h-96 space-y-2 overflow-y-auto pr-1">
              {picker.filteredRevisions.map((rev) => {
                const selected =
                  activeRevision?.revision_id === rev.revision_id;
                return (
                  <button
                    key={rev.revision_id}
                    type="button"
                    onClick={() => {
                      setSelectedRevisionId(rev.revision_id);
                      assignMutation.reset();
                    }}
                    className={`w-full cursor-pointer space-y-1 rounded-md border p-3 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      selected
                        ? 'border-primary/50 bg-primary/10'
                        : 'border-border bg-background hover:bg-surface-2'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-foreground">
                        {rev.revision_id.slice(0, 8)}…
                      </span>
                      <span className="rounded border border-border bg-surface-1 px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                        {rev.source ?? 'UNKNOWN'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 font-mono text-muted-foreground">
                      <span>SHA {rev.sha256.slice(0, 12)}</span>
                      <span>{formatFleetTimestamp(rev.created_at)}</span>
                    </div>
                  </button>
                );
              })}
              {picker.hasNextPage ? (
                <button
                  type="button"
                  disabled={picker.isFetchingNextPage}
                  onClick={picker.fetchNextPage}
                  className="h-8 w-full cursor-pointer rounded-md border border-border bg-surface-2 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  {picker.isFetchingNextPage
                    ? 'Loading more revisions…'
                    : 'Load more revisions'}
                </button>
              ) : null}
            </div>
          )}
        </div>

        <div className="space-y-4">
          {activeRevision ? (
            <>
              <AgentCompatibilityCard
                key={activeRevision.revision_id}
                agentId={agentId}
                fixedRevisionId={activeRevision.revision_id}
              />

              {canDiffCurrent ? (
                <div
                  role="group"
                  aria-label="Assign preview mode"
                  className="inline-flex rounded-md border border-border bg-background p-0.5 text-xs"
                >
                  {(
                    [
                      { id: 'yaml', label: 'YAML Preview' },
                      { id: 'diff', label: 'Diff vs Current' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      aria-pressed={previewMode === mode.id}
                      onClick={() => setPreviewMode(mode.id)}
                      className={`h-7 cursor-pointer rounded px-2.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        previewMode === mode.id
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              ) : null}

              {activeRevisionDetailQuery.isLoading ||
              (showDiff && currentRevisionQuery.isLoading) ? (
                <div className="rounded-lg border border-border bg-background p-4 text-xs text-muted-foreground">
                  {showDiff
                    ? 'Loading revision comparison…'
                    : 'Loading revision YAML…'}
                </div>
              ) : showDiff && currentRevisionId ? (
                <FleetYamlDiffViewer
                  previousYaml={currentRevisionQuery.data?.data.raw_yaml ?? ''}
                  currentYaml={
                    activeRevisionDetailQuery.data?.data.raw_yaml ?? ''
                  }
                  previousRevisionId={currentRevisionId}
                  currentRevisionId={activeRevision.revision_id}
                  previousLabel={`Current ${currentRevisionId.slice(0, 8)}`}
                  currentLabel={`Selected ${activeRevision.revision_id.slice(0, 8)}`}
                  maxHeightClass="max-h-64"
                />
              ) : (
                <FleetCodeViewer
                  title={`YAML Preview · ${activeRevision.revision_id.slice(0, 8)}`}
                  content={activeRevisionDetailQuery.data?.data.raw_yaml ?? ''}
                  maxHeightClass="max-h-64"
                />
              )}
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-border bg-background p-6 text-center text-xs text-muted-foreground">
              Select a validated revision on the left to inspect its YAML and
              run a compatibility check.
            </div>
          )}

          {errorMessage ? (
            <p
              role="alert"
              className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
            >
              {errorMessage}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={assignMutation.isPending}
              className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAssign}
              disabled={!activeRevision || assignMutation.isPending}
              className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {assignMutation.isPending ? 'Assigning…' : 'Assign Revision'}
            </button>
          </div>
        </div>
      </div>
    </ModalLayout>
  );
}
