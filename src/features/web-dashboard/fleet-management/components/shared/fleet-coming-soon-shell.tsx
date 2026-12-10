'use client';

import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

interface FleetComingSoonShellProps {
  title: string;
  description: string;
  icon: LucideIcon;
  extraContent?: ReactNode;
}

export function FleetComingSoonShell({
  title,
  description,
  icon: Icon,
  extraContent,
}: FleetComingSoonShellProps) {
  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
        <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
          {title}
        </h1>
        <Link
          href="/fleet"
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft
            className="size-3.5"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span>Back to Inventory</span>
        </Link>
      </header>

      <div className="blueprint-grid flex flex-1 items-center justify-center p-8">
        <div className="max-w-md space-y-4 rounded-lg border border-border bg-surface-1 p-6 text-center">
          <div className="mx-auto grid size-10 place-items-center rounded-md border border-border bg-surface-2 text-primary">
            <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-foreground text-balance">
              {title}
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
              {description}
            </p>
          </div>
          {extraContent}
        </div>
      </div>
    </div>
  );
}
