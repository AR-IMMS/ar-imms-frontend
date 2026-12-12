'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import { useFleetRevisionQuery } from '@/hooks/fleet/use-fleet-config-queries';
import type { FleetRevisionSource } from '@/types/fleet-config';
import { useFleetRevisionPicker } from '../../hooks/useFleetRevisionPicker';
import { FLEET_REVISION_SOURCE_OPTIONS } from '../../lib/fleet-composer-constants';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';
import { FleetComponentGroups } from '../shared/fleet-component-groups';
import { FleetTableSkeleton } from '../shared/fleet-state-views';
import { FleetRevisionSourceBadge } from '../shared/fleet-status-badge';

interface DeploymentStepRevisionProps {
  selectedRevisionId: string;
  onSelectRevision: (_revisionId: string) => void;
}

export function DeploymentStepRevision({
  selectedRevisionId,
  onSelectRevision,
}: DeploymentStepRevisionProps) {
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<FleetRevisionSource | 'ALL'>(
    'ALL'
  );

  const picker = useFleetRevisionPicker({
    search,
    source: sourceFilter,
    selectedRevisionId,
  });
  const selectedDetailQuery = useFleetRevisionQuery(
    selectedRevisionId,
    Boolean(selectedRevisionId)
  );

  const selectedSummary =
    picker.revisions.find((rev) => rev.revision_id === selectedRevisionId) ??
    null;
  const selectedDetail = selectedDetailQuery.data?.data;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-52 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search validated revisions"
              placeholder="Filter by ID, SHA-256, description, or component…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background pr-3 pl-8.5 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <select
            aria-label="Filter revisions by source"
            value={sourceFilter}
            onChange={(event) =>
              setSourceFilter(event.target.value as FleetRevisionSource | 'ALL')
            }
            className="h-9 cursor-pointer rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="ALL">All sources</option>
            {FLEET_REVISION_SOURCE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {picker.isLoading ? (
          <FleetTableSkeleton rows={4} />
        ) : picker.filteredRevisions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-background p-6 text-center text-xs text-muted-foreground">
            No validated revisions match your filter.
          </div>
        ) : (
          <div className="custom-scrollbar max-h-96 space-y-2 overflow-y-auto pr-1">
            {picker.filteredRevisions.map((rev) => {
              const isSelected = selectedRevisionId === rev.revision_id;
              return (
                <button
                  key={rev.revision_id}
                  type="button"
                  onClick={() => onSelectRevision(rev.revision_id)}
                  className={`w-full cursor-pointer space-y-1.5 rounded-md border p-3 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isSelected
                      ? 'border-primary/50 bg-primary/10'
                      : 'border-border bg-background hover:bg-surface-2'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-foreground">
                      {rev.revision_id.slice(0, 8)}…
                    </span>
                    <div className="flex items-center gap-1.5">
                      <FleetRevisionSourceBadge source={rev.source} />
                      <span className="rounded border border-neon-green/35 bg-neon-green/10 px-1.5 py-0.5 font-mono text-xs text-neon-green">
                        {rev.status}
                      </span>
                    </div>
                  </div>
                  {rev.description ? (
                    <div className="truncate text-foreground">
                      {rev.description}
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums text-muted-foreground">
                    <span>SHA {rev.sha256.slice(0, 12)}</span>
                    <span>
                      {rev.required_components.length} components ·{' '}
                      {formatFleetTimestamp(rev.created_at)}
                    </span>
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
        {selectedSummary ? (
          <>
            <div className="rounded-lg border border-border bg-background px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-muted-foreground">Selected Revision</span>
                <CopyableUserId value={selectedSummary.revision_id} size="xs" />
              </div>
            </div>

            {selectedDetailQuery.isLoading ? (
              <FleetTableSkeleton rows={4} />
            ) : (
              <FleetCodeViewer
                title={`YAML Preview · ${selectedSummary.revision_id.slice(0, 8)}`}
                content={selectedDetail?.raw_yaml ?? ''}
                maxHeightClass="max-h-60"
              />
            )}

            <DetailSection
              title="Required Components"
              count={selectedSummary.required_components.length}
            >
              <FleetComponentGroups
                items={selectedSummary.required_components}
              />
            </DetailSection>
          </>
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-background p-8 text-center text-xs text-muted-foreground">
            Select a validated revision on the left to inspect its OTel YAML and
            required components before selecting targets.
          </div>
        )}
      </div>
    </div>
  );
}
