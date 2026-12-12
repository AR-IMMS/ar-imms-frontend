import { parseToLocalDate } from '@/lib/utils/formatTime';

export interface HistoryInterval {
  valid_from: string;
  valid_to: string | null;
}

/**
 * Sorts lifecycle/placement history intervals with active entries first (`valid_to === null`),
 * followed by closed intervals newest-first by `valid_from` (tie-breaking on `valid_to`).
 */
export function sortHistoryEntries<T extends HistoryInterval>(
  entries: T[]
): T[] {
  return [...entries].sort((a, b) => {
    const aCurrent = a.valid_to === null;
    const bCurrent = b.valid_to === null;
    if (aCurrent !== bCurrent) {
      return aCurrent ? -1 : 1;
    }

    const fromDiff =
      (parseToLocalDate(b.valid_from)?.getTime() ?? 0) -
      (parseToLocalDate(a.valid_from)?.getTime() ?? 0);
    if (fromDiff !== 0) return fromDiff;

    const aTo = a.valid_to ? (parseToLocalDate(a.valid_to)?.getTime() ?? 0) : 0;
    const bTo = b.valid_to ? (parseToLocalDate(b.valid_to)?.getTime() ?? 0) : 0;
    return bTo - aTo;
  });
}

/**
 * Formats an ISO timestamp into a compact single-line `DD/MM/YYYY · HH:mm:ss` string.
 */
export function formatHistoryDateTime(iso: string | null): string {
  const localDate = parseToLocalDate(iso);
  if (!localDate) return 'N/A';

  const pad = (n: number) => String(n).padStart(2, '0');
  const dd = pad(localDate.getDate());
  const MM = pad(localDate.getMonth() + 1);
  const yyyy = localDate.getFullYear();
  const HH = pad(localDate.getHours());
  const mm = pad(localDate.getMinutes());
  const ss = pad(localDate.getSeconds());

  return `${dd}/${MM}/${yyyy} · ${HH}:${mm}:${ss}`;
}

/**
 * Returns a compact human-readable duration (`<1m`, `12m`, `2h 15m`, `3d 4h`)
 * for closed intervals, or `null` for currently open intervals.
 */
export function formatHistoryDuration(
  fromIso: string,
  toIso: string | null
): string | null {
  if (!toIso) return null;
  const from = parseToLocalDate(fromIso);
  const to = parseToLocalDate(toIso);
  if (!from || !to) return null;

  const diffMs = Math.max(0, to.getTime() - from.getTime());
  const totalMinutes = Math.floor(diffMs / 60_000);
  if (totalMinutes < 1) return '<1m';

  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  return `${minutes}m`;
}
