'use client';

import { useMemo } from 'react';
import { History } from 'lucide-react';
import { useRackListQuery } from '@/hooks/asset/use-asset-queries';
import type { AssetApiPlacementHistoryEntry } from '@/types/assets';
import {
  formatHistoryDateTime,
  formatHistoryDuration,
  sortHistoryEntries,
} from '../../lib/utils/history-format';
import { DetailSection } from './detail-section';

interface NodePlacementHistoryProps {
  entries: AssetApiPlacementHistoryEntry[];
  isLoading: boolean;
}

export function NodePlacementHistory({
  entries,
  isLoading,
}: NodePlacementHistoryProps) {
  const racksQuery = useRackListQuery();

  const rackNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const rack of racksQuery.data?.data ?? []) {
      map.set(rack.id, rack.name);
    }
    return map;
  }, [racksQuery.data]);

  const sortedEntries = useMemo(() => sortHistoryEntries(entries), [entries]);

  return (
    <DetailSection
      title="Placement history"
      icon={<History className="size-3.5 text-muted-foreground" />}
      count={entries.length}
    >
      {isLoading ? (
        <div className="space-y-2 p-3.5" aria-busy="true">
          <div className="h-14 animate-pulse rounded-md bg-surface-2" />
          <div className="h-14 animate-pulse rounded-md bg-surface-2" />
        </div>
      ) : sortedEntries.length === 0 ? (
        <div className="p-4 text-center text-xs text-muted-foreground">
          No placement history recorded yet.
        </div>
      ) : (
        <ol className="custom-scrollbar max-h-72 divide-y divide-border overflow-y-auto">
          {sortedEntries.map((entry, idx) => {
            const isCurrent = entry.valid_to === null;
            const rackName = rackNameById.get(entry.rack_id);
            const duration = formatHistoryDuration(
              entry.valid_from,
              entry.valid_to
            );

            return (
              <li
                key={`${entry.rack_id}-${entry.valid_from}-${idx}`}
                className="relative py-3 pl-7 pr-3.5 text-xs"
              >
                {/* Vertical CAD timeline guide */}
                <span
                  aria-hidden="true"
                  className={`absolute left-3.5 top-0 bottom-0 w-px ${
                    idx === 0 ? 'top-4' : ''
                  } ${idx === sortedEntries.length - 1 ? 'bottom-4' : ''} bg-border`}
                />
                <span
                  aria-hidden="true"
                  className={`absolute left-[11px] top-4 size-2 rounded-full ring-2 ring-surface-1 ${
                    isCurrent
                      ? 'bg-neon-green'
                      : 'border border-muted-foreground/50 bg-surface-2'
                  }`}
                />

                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded border border-entity-rack/30 bg-entity-rack/10 px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-entity-rack">
                      U{entry.u_position}
                    </span>
                    <span
                      className="truncate font-medium text-foreground"
                      title={rackName ?? entry.rack_id}
                    >
                      {rackName ?? `Rack ${entry.rack_id.slice(0, 8)}…`}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {duration && (
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {duration}
                      </span>
                    )}
                    <span
                      className={`rounded border px-1.5 py-0.5 text-xs font-medium ${
                        isCurrent
                          ? 'border-neon-green/30 bg-neon-green/10 text-neon-green'
                          : 'border-border bg-surface-2 text-muted-foreground'
                      }`}
                    >
                      {isCurrent ? 'Current' : 'Closed'}
                    </span>
                  </div>
                </div>

                {!rackName && (
                  <div
                    translate="no"
                    className="mt-1 truncate font-mono text-xs text-muted-foreground"
                    title={entry.rack_id}
                  >
                    ID: {entry.rack_id}
                  </div>
                )}

                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-0.5 font-mono text-xs tabular-nums">
                  <dt className="text-muted-foreground">From</dt>
                  <dd className="whitespace-nowrap text-right text-foreground/90">
                    {formatHistoryDateTime(entry.valid_from)}
                  </dd>
                  <dt className="text-muted-foreground">To</dt>
                  <dd
                    className={`whitespace-nowrap text-right ${
                      isCurrent
                        ? 'font-medium text-neon-green'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {entry.valid_to
                      ? formatHistoryDateTime(entry.valid_to)
                      : 'Present'}
                  </dd>
                </dl>
              </li>
            );
          })}
        </ol>
      )}
    </DetailSection>
  );
}
