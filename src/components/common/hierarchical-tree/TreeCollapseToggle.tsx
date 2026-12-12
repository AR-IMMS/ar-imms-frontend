'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface TreeCollapseToggleProps {
  isCollapsed: boolean;
  onToggle: () => void;
  onExpand: () => void;
}

export function TreeCollapseToggle({
  isCollapsed,
  onToggle,
  onExpand,
}: TreeCollapseToggleProps) {
  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        className={`absolute top-1/2 z-30 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-surface-1 text-foreground shadow-sm transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          isCollapsed ? '' : '-right-3.5'
        }`}
        title={isCollapsed ? 'Expand Tree Sidebar' : 'Collapse Tree Sidebar'}
        aria-label={
          isCollapsed ? 'Expand tree sidebar' : 'Collapse tree sidebar'
        }
      >
        {isCollapsed ? (
          <ChevronRight className="size-3.5" aria-hidden="true" />
        ) : (
          <ChevronLeft className="size-3.5" aria-hidden="true" />
        )}
      </button>

      {isCollapsed && (
        <button
          type="button"
          aria-label="Expand tree sidebar"
          onClick={onExpand}
          className="absolute inset-y-0 right-0 w-4 cursor-pointer"
        />
      )}
    </>
  );
}
