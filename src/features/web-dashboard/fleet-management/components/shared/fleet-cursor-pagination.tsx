'use client';

interface FleetCursorPaginationProps {
  pageIndex: number;
  itemCount: number;
  hasPrevious: boolean;
  nextCursor: string | null | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  canQuery?: boolean;
  itemLabel?: { singular: string; plural: string };
  onPrevious: () => void;
  onNext: () => void;
}

export function FleetCursorPagination({
  pageIndex,
  itemCount,
  hasPrevious,
  nextCursor,
  isLoading,
  isFetching,
  isError,
  canQuery = true,
  itemLabel = { singular: 'item', plural: 'items' },
  onPrevious,
  onNext,
}: FleetCursorPaginationProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="text-xs tabular-nums text-muted-foreground">
        Page {pageIndex} · {itemCount}{' '}
        {itemCount === 1 ? itemLabel.singular : itemLabel.plural} shown
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!canQuery || !hasPrevious || isLoading || isFetching}
          onClick={onPrevious}
          className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={
            !canQuery || isLoading || isFetching || isError || !nextCursor
          }
          onClick={onNext}
          className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
