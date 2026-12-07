'use client';

import { History } from 'lucide-react';
import { formatToExactDateTime } from '@/lib/utils/formatTime';
import type { AssetApiRackLocationHistoryEntry } from '@/types/assets';
import { formatCellLabel } from '../../lib/utils/room-grid';

interface RackHistoryListProps {
  locations: AssetApiRackLocationHistoryEntry[];
  isLoading: boolean;
}

export function RackHistoryList({
  locations,
  isLoading,
}: RackHistoryListProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5 label-mono text-[10px] text-muted-foreground light:font-bold border-b border-[#25304A]/60 pb-1">
        <History className="size-3.5 text-cyan-ice" />
        <span>LOCATION HISTORY ({locations.length})</span>
      </div>

      {isLoading ? (
        <div className="space-y-1.5" aria-busy="true">
          <div className="h-12 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
          <div className="h-12 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
        </div>
      ) : locations.length === 0 ? (
        <div className="panel light:bg-secondary p-4 text-center font-mono text-[11px] text-muted-foreground">
          No location history recorded yet.
        </div>
      ) : (
        <ul className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar pr-0.5">
          {locations.map((entry, idx) => (
            <li
              key={`${entry.room_id}-${entry.valid_from}-${idx}`}
              className="panel light:bg-secondary p-2.5 font-mono text-[10px] space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground tabular-nums">
                  {formatCellLabel(entry.column, entry.row)} · {entry.rotation}°
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                    entry.valid_to === null
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-surface-2 text-muted-foreground'
                  }`}
                >
                  {entry.valid_to === null ? 'CURRENT' : 'CLOSED'}
                </span>
              </div>
              <div className="truncate text-muted-foreground">
                Room: {entry.room_id}
              </div>
              <div className="text-[9px] tabular-nums text-muted-foreground/80">
                {formatToExactDateTime(entry.valid_from)} →{' '}
                {entry.valid_to
                  ? formatToExactDateTime(entry.valid_to)
                  : 'Present'}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
