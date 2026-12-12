'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { useFleetRevisionPicker } from '../../hooks/useFleetRevisionPicker';

interface PolicyRevisionPickerProps {
  value: string;
  onChange: (_revisionId: string) => void;
}

export function PolicyRevisionPicker({
  value,
  onChange,
}: PolicyRevisionPickerProps) {
  const [revSearch, setRevSearch] = useState('');

  const picker = useFleetRevisionPicker({
    search: revSearch,
    selectedRevisionId: value,
  });

  return (
    <div className="space-y-2">
      <label
        htmlFor="policy-rev-search"
        className="block font-medium text-foreground"
      >
        Target Validated Revision
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id="policy-rev-search"
          type="search"
          value={revSearch}
          onChange={(event) => setRevSearch(event.target.value)}
          placeholder="Search revisions by ID, SHA-256, or description…"
          className="h-9 w-full rounded-md border border-input bg-background pr-3 pl-8.5 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="custom-scrollbar max-h-48 space-y-1.5 overflow-y-auto pr-1">
        {picker.filteredRevisions.map((rev) => {
          const selected = value === rev.revision_id;
          return (
            <button
              key={rev.revision_id}
              type="button"
              onClick={() => onChange(rev.revision_id)}
              className={`w-full cursor-pointer rounded-md border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                selected
                  ? 'border-primary/50 bg-primary/10'
                  : 'border-border bg-background hover:bg-surface-2'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-mono">
                <span className="font-semibold text-foreground">
                  {rev.revision_id.slice(0, 8)}…
                </span>
                <span className="text-muted-foreground">
                  SHA {rev.sha256.slice(0, 10)}
                </span>
              </div>
              {rev.description ? (
                <div className="mt-0.5 truncate text-muted-foreground">
                  {rev.description}
                </div>
              ) : null}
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
    </div>
  );
}
