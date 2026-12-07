'use client';

import { History, QrCode } from 'lucide-react';
import { formatToExactDateTime } from '@/lib/utils/formatTime';
import type { AssetApiPlacementHistoryEntry } from '@/types/assets';

interface NodePlacementHistoryProps {
  entries: AssetApiPlacementHistoryEntry[];
  isLoading: boolean;
  canOpenQr: boolean;
  onOpenQr: () => void;
}

export function NodePlacementHistory({
  entries,
  isLoading,
  canOpenQr,
  onOpenQr,
}: NodePlacementHistoryProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 border-b border-[#25304A]/60 pb-1">
        <div className="flex items-center gap-1.5 label-mono text-[11px] text-muted-foreground light:font-bold">
          <History className="size-3.5 text-cyan-ice" /> PLACEMENT HISTORY (
          {entries.length})
        </div>
        <button
          type="button"
          disabled={!canOpenQr}
          onClick={onOpenQr}
          className="inline-flex items-center gap-1 rounded border border-cyan/30 bg-cyan/5 px-2 py-1 font-mono text-[9px] font-bold text-cyan transition hover:bg-cyan/15 disabled:opacity-40"
        >
          <QrCode className="size-3" /> QR
        </button>
      </div>

      {isLoading ? (
        <div className="h-14 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
      ) : entries.length === 0 ? (
        <div className="panel light:bg-secondary p-4 text-center font-mono text-[11px] text-muted-foreground">
          No placement history recorded yet.
        </div>
      ) : (
        <ul className="space-y-1.5 max-h-44 overflow-y-auto custom-scrollbar pr-0.5">
          {entries.map((entry, idx) => (
            <li
              key={`${entry.rack_id}-${entry.valid_from}-${idx}`}
              className="panel light:bg-secondary p-2.5 font-mono text-[10px] space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground tabular-nums">
                  U{entry.u_position}
                </span>
                <span className="text-[9px] text-muted-foreground">
                  {entry.valid_to === null ? 'CURRENT' : 'CLOSED'}
                </span>
              </div>
              <div className="truncate text-muted-foreground">
                Rack: {entry.rack_id}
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
