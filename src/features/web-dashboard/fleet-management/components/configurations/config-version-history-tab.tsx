'use client';

import {
  Check,
  Copy,
  Eye,
  GitCompareArrows,
  History,
  Rocket,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFleetConfigurationRevisionsQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { FLEET_REVISIONS_PAGE_LIMIT } from '../../lib/fleet-constants';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import { FleetCursorPagination } from '../shared/fleet-cursor-pagination';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetRevisionSourceBadge } from '../shared/fleet-status-badge';

const ACTION_BTN =
  'inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-2/60 px-2 text-[11px] font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function ShortHashCopy({ sha256 }: { sha256: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function handleCopy(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(sha256);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="inline-flex items-center gap-1">
      <span
        translate="no"
        title={sha256}
        className="font-mono text-xs tabular-nums text-foreground/90"
      >
        {sha256.slice(0, 7)}
      </span>
      <button
        type="button"
        onClick={(e) => void handleCopy(e)}
        aria-label={`Copy SHA-256 ${sha256.slice(0, 7)}`}
        title={copied ? 'Copied' : 'Copy full SHA-256'}
        className="inline-flex size-5 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
      >
        {copied ? (
          <Check className="size-3 text-neon-green" aria-hidden="true" />
        ) : (
          <Copy className="size-3" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

interface ConfigVersionHistoryTabProps {
  configId: string;
  latestVersion: number;
  activeRevisionId: string;
  canDeploy: boolean;
  onViewRevision: (_revisionId: string) => void;
  onCompareRevision: (_revisionId: string) => void;
  onDeployRevision: (_revisionId: string) => void;
}

export function ConfigVersionHistoryTab({
  configId,
  latestVersion,
  activeRevisionId,
  canDeploy,
  onViewRevision,
  onCompareRevision,
  onDeployRevision,
}: ConfigVersionHistoryTabProps) {
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [history, setHistory] = useState<Array<string | undefined>>([]);

  const revisionsQuery = useFleetConfigurationRevisionsQuery(configId, {
    limit: FLEET_REVISIONS_PAGE_LIMIT,
    ...(cursor ? { cursor } : {}),
  });

  const revisions = revisionsQuery.data?.data ?? [];
  const nextCursor = revisionsQuery.data?.pagination.next_cursor ?? null;

  function goToNext() {
    if (!nextCursor) return;
    setHistory((prev) => [...prev, cursor]);
    setCursor(nextCursor);
  }

  function goToPrevious() {
    if (history.length === 0) return;
    const prevCursor = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setCursor(prevCursor);
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-lg border border-border bg-surface-1">
        {revisionsQuery.isError ? (
          <FleetErrorState
            error={revisionsQuery.error}
            fallbackMessage="Unable to load configuration version history."
            onRetry={() => void revisionsQuery.refetch()}
            isRetrying={revisionsQuery.isFetching}
          />
        ) : revisionsQuery.isLoading ? (
          <FleetTableSkeleton rows={4} />
        ) : revisions.length === 0 ? (
          <FleetEmptyState
            icon={History}
            title="No versions recorded"
            description="Saved versions for this configuration will appear here."
          />
        ) : (
          <div className="custom-scrollbar overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left">
              <thead className="bg-surface-2">
                <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    Version
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Hash
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Source
                  </th>
                  <th scope="col" className="min-w-[220px] px-3 py-3">
                    Change Note
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Created At
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Created By
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70 text-xs">
                {revisions.map((rev) => {
                  const isLatest = rev.version === latestVersion;
                  const isViewing = rev.revision_id === activeRevisionId;
                  return (
                    <tr
                      key={rev.revision_id}
                      className={`transition-colors ${
                        isViewing ? 'bg-primary/5' : 'hover:bg-surface-2/60'
                      }`}
                    >
                      <td className="px-4 py-3 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-foreground">
                            v{rev.version}
                          </span>
                          {isLatest ? (
                            <span className="rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary">
                              Latest
                            </span>
                          ) : null}
                          {isViewing ? (
                            <span className="rounded border border-neon-green/35 bg-neon-green/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-neon-green">
                              Viewing
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-3 py-3 align-middle whitespace-nowrap">
                        <ShortHashCopy sha256={rev.sha256} />
                      </td>
                      <td className="px-3 py-3 align-middle whitespace-nowrap">
                        <FleetRevisionSourceBadge source={rev.source} />
                      </td>
                      <td className="max-w-[320px] px-3 py-3 align-middle text-foreground/90">
                        <span
                          title={rev.change_note ?? undefined}
                          className="line-clamp-2 leading-relaxed"
                        >
                          {rev.change_note?.trim() || '—'}
                        </span>
                      </td>
                      <td className="px-3 py-3 align-middle whitespace-nowrap font-mono text-xs tabular-nums text-foreground/90">
                        {formatFleetTimestamp(rev.created_at)}
                      </td>
                      <td className="px-3 py-3 align-middle whitespace-nowrap">
                        <FleetActorIdentity
                          actorId={rev.created_by}
                          layout="compact"
                        />
                      </td>
                      <td className="px-4 py-3 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewRevision(rev.revision_id)}
                            className={ACTION_BTN}
                          >
                            <Eye className="size-3" aria-hidden="true" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onCompareRevision(rev.revision_id)}
                            className={ACTION_BTN}
                          >
                            <GitCompareArrows
                              className="size-3"
                              aria-hidden="true"
                            />
                            <span>Compare</span>
                          </button>
                          {canDeploy ? (
                            <button
                              type="button"
                              onClick={() => onDeployRevision(rev.revision_id)}
                              title={`Deploy version v${rev.version}`}
                              className={`${ACTION_BTN} border-primary/35 text-primary hover:bg-primary/10`}
                            >
                              <Rocket className="size-3" aria-hidden="true" />
                              <span>Deploy</span>
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <FleetCursorPagination
        pageIndex={history.length}
        itemCount={revisions.length}
        hasPrevious={history.length > 0}
        nextCursor={nextCursor}
        canQuery
        isLoading={revisionsQuery.isLoading}
        isFetching={revisionsQuery.isFetching}
        isError={revisionsQuery.isError}
        onPrevious={goToPrevious}
        onNext={goToNext}
      />
    </div>
  );
}
