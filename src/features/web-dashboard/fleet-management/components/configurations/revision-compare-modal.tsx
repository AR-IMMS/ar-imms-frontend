'use client';

import { useState } from 'react';
import { ArrowLeftRight, Search } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import { useFleetRevisionQuery } from '@/hooks/fleet/use-fleet-config-queries';
import type { FleetRevisionSummary } from '@/types/fleet-config';
import { useFleetRevisionPicker } from '../../hooks/useFleetRevisionPicker';
import { FleetTableSkeleton } from '../shared/fleet-state-views';
import { FleetYamlDiffViewer } from '../shared/fleet-yaml-diff-viewer';

interface RevisionCompareModalProps {
  initialBaseId?: string;
  initialTargetId?: string;
  onClose: () => void;
}

function formatOptionLabel(rev: FleetRevisionSummary): string {
  const desc = rev.description?.trim() ? ` · ${rev.description.trim()}` : '';
  return `${rev.revision_id.slice(0, 8)}… (${rev.source ?? 'UNKNOWN'} · SHA ${rev.sha256.slice(0, 8)})${desc}`;
}

export function RevisionCompareModal({
  initialBaseId = '',
  initialTargetId = '',
  onClose,
}: RevisionCompareModalProps) {
  const [search, setSearch] = useState('');
  const [baseId, setBaseId] = useState(initialBaseId);
  const [targetId, setTargetId] = useState(initialTargetId);

  const picker = useFleetRevisionPicker({
    search,
    selectedRevisionId: baseId || targetId,
  });

  const resolvedBaseId =
    baseId ||
    picker.revisions[1]?.revision_id ||
    picker.revisions[0]?.revision_id ||
    '';
  const resolvedTargetId = targetId || picker.revisions[0]?.revision_id || '';

  const baseQuery = useFleetRevisionQuery(
    resolvedBaseId,
    Boolean(resolvedBaseId)
  );
  const targetQuery = useFleetRevisionQuery(
    resolvedTargetId,
    Boolean(resolvedTargetId)
  );

  const baseRevision = baseQuery.data?.data;
  const targetRevision = targetQuery.data?.data;
  const isSameRevision =
    Boolean(resolvedBaseId) && resolvedBaseId === resolvedTargetId;

  function handleSwap() {
    setBaseId(resolvedTargetId);
    setTargetId(resolvedBaseId);
  }

  return (
    <ModalLayout
      title="Compare Revisions"
      maxWidth="max-w-5xl"
      onClose={onClose}
    >
      <div className="custom-scrollbar space-y-4 overflow-y-auto p-6 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-60 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter revisions for comparison"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search or paste a Revision UUID to include…"
              className="h-9 w-full rounded-md border border-input bg-background pr-3 pl-8.5 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {picker.hasNextPage ? (
            <button
              type="button"
              disabled={picker.isFetchingNextPage}
              onClick={picker.fetchNextPage}
              className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-3 font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              {picker.isFetchingNextPage
                ? 'Loading more…'
                : 'Load more revisions'}
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <label className="space-y-1.5">
            <span className="block font-semibold text-muted-foreground">
              Base Revision (Old)
            </span>
            <select
              aria-label="Base revision"
              value={resolvedBaseId}
              onChange={(event) => setBaseId(event.target.value)}
              className="h-9 w-full cursor-pointer rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {picker.filteredRevisions.map((rev) => (
                <option key={rev.revision_id} value={rev.revision_id}>
                  {formatOptionLabel(rev)}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleSwap}
            title="Swap Base and Target revisions"
            aria-label="Swap Base and Target revisions"
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeftRight className="size-3.5" aria-hidden="true" />
            <span className="md:sr-only">Swap</span>
          </button>

          <label className="space-y-1.5">
            <span className="block font-semibold text-muted-foreground">
              Target Revision (New)
            </span>
            <select
              aria-label="Target revision"
              value={resolvedTargetId}
              onChange={(event) => setTargetId(event.target.value)}
              className="h-9 w-full cursor-pointer rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {picker.filteredRevisions.map((rev) => (
                <option key={rev.revision_id} value={rev.revision_id}>
                  {formatOptionLabel(rev)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {picker.isLoading ? (
          <FleetTableSkeleton rows={4} />
        ) : !resolvedBaseId || !resolvedTargetId ? (
          <div className="rounded-lg border border-dashed border-border bg-background p-6 text-center text-muted-foreground">
            Select two revisions to compare their OpenTelemetry configurations.
          </div>
        ) : isSameRevision ? (
          <div className="rounded-lg border border-border bg-background p-6 text-center text-muted-foreground">
            Base and Target point to the same revision (
            <span className="font-mono text-foreground">
              {resolvedBaseId.slice(0, 8)}…
            </span>
            ). Choose two distinct revisions to inspect changes.
          </div>
        ) : baseQuery.isLoading || targetQuery.isLoading ? (
          <FleetTableSkeleton rows={4} />
        ) : (
          <FleetYamlDiffViewer
            previousYaml={baseRevision?.raw_yaml ?? ''}
            currentYaml={targetRevision?.raw_yaml ?? ''}
            previousRevisionId={resolvedBaseId}
            currentRevisionId={resolvedTargetId}
            previousLabel={`Base ${resolvedBaseId.slice(0, 8)}`}
            currentLabel={`Target ${resolvedTargetId.slice(0, 8)}`}
          />
        )}
      </div>
    </ModalLayout>
  );
}
