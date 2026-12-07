'use client';

import type { ReactNode } from 'react';

interface DetailSectionProps {
  title: string;
  icon?: ReactNode;
  count?: number;
  rightSlot?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Distinct Blueprint CAD module container for right-hand detail panels.
 * Uses a recessed `surface-2` header bar and crisp border so adjacent sections
 * (Specs, Placed Entities, History) stay visually separated.
 */
export function DetailSection({
  title,
  icon,
  count,
  rightSlot,
  children,
  className = '',
}: DetailSectionProps) {
  return (
    <section
      className={`overflow-hidden rounded-lg border border-border bg-surface-1 ${className}`}
    >
      <header className="flex items-center justify-between gap-2 border-b border-border bg-surface-2/80 px-3.5 py-2">
        <h3 className="flex min-w-0 items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
          {icon ? (
            <span className="flex shrink-0 items-center" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <span className="truncate">{title}</span>
        </h3>
        <div className="flex shrink-0 items-center gap-2">
          {rightSlot}
          {count !== undefined && (
            <span className="rounded-full border border-border bg-surface-1 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums leading-none text-muted-foreground">
              {count}
            </span>
          )}
        </div>
      </header>
      <div>{children}</div>
    </section>
  );
}
