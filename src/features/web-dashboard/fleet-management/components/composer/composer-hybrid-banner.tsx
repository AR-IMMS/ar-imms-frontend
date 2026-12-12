'use client';

import { Layers, X } from 'lucide-react';

interface ComposerHybridBannerProps {
  sourceNote?: string;
  preservedItems: readonly string[];
  onDropPreserved: () => void;
}

/**
 * Displays clone provenance and preserved Raw-only blocks (`extensions`, `connectors`)
 * when editing a hybrid config inside Visual Composer.
 */
export function ComposerHybridBanner({
  sourceNote,
  preservedItems,
  onDropPreserved,
}: ComposerHybridBannerProps) {
  if (!sourceNote && preservedItems.length === 0) {
    return null;
  }

  return (
    <div className="space-y-1.5 border-b border-border bg-surface-2/60 px-4 py-2 text-xs">
      {sourceNote ? (
        <p className="text-muted-foreground">{sourceNote}</p>
      ) : null}

      {preservedItems.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber/40 bg-amber/10 px-2.5 py-1.5 text-amber">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <Layers className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="font-semibold">Preserved Raw-only blocks:</span>
            <span className="font-mono text-foreground">
              {preservedItems.join(' · ')}
            </span>
          </div>
          <button
            type="button"
            onClick={onDropPreserved}
            className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded border border-amber/40 bg-background px-2 font-mono text-xs text-amber transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3" aria-hidden="true" />
            <span>Drop Raw-only blocks</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
