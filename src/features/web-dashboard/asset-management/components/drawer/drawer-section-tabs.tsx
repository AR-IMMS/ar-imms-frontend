'use client';

import type { DrawerSectionTab } from '../../lib/constant';

interface DrawerSectionTabsProps {
  isOpen: boolean;
  activeSection: DrawerSectionTab;
  unmappedTotalCount: number;
  retiredTotalCount: number;
  isCanvasDragging: boolean;
  onSelectSection: (_section: DrawerSectionTab) => void;
}

export function DrawerSectionTabs({
  isOpen,
  activeSection,
  unmappedTotalCount,
  retiredTotalCount,
  isCanvasDragging,
  onSelectSection,
}: DrawerSectionTabsProps) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <button
        type="button"
        aria-pressed={isOpen && activeSection === 'unmapped'}
        onClick={() => onSelectSection('unmapped')}
        className={`flex items-center gap-2 px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-cyan ${
          activeSection === 'unmapped'
            ? 'bg-cyan/10 text-cyan'
            : 'text-muted-foreground hover:text-foreground'
        }`}
      >
        <span>UNMAPPED ASSETS</span>
        <span className="bg-cyan/10 border border-cyan/30 text-cyan rounded-full px-2 py-0.5 text-[11px] tabular-nums">
          {unmappedTotalCount}
        </span>
      </button>
      <button
        type="button"
        aria-pressed={isOpen && activeSection === 'retired'}
        onClick={() => onSelectSection('retired')}
        className={`flex items-center gap-2 px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-cyan ${
          activeSection === 'retired'
            ? 'bg-critical/10 text-critical'
            : 'text-muted-foreground hover:text-foreground'
        }`}
      >
        <span>RETIRED ASSETS</span>
        <span className="bg-critical/10 border border-critical/30 text-critical rounded-full px-2 py-0.5 text-[11px] tabular-nums">
          {retiredTotalCount}
        </span>
      </button>
      {isCanvasDragging && (
        <span className="text-[10px] text-amber animate-pulse font-bold ml-2">
          DROP HERE TO UNPLACE / UNMAP ASSET
        </span>
      )}
    </div>
  );
}
