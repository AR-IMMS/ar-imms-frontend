'use client';

import type { AssetApiAsset } from '@/types/assets';

interface NodeSlotGridProps {
  capacity: number;
  nodeId: string;
  occupiedMap: Map<number, AssetApiAsset>;
  selectedSlot: number | null;
  disabled?: boolean;
  onSelectSlot: (_slotNum: number) => void;
}

export function NodeSlotGrid({
  capacity,
  nodeId,
  occupiedMap,
  selectedSlot,
  disabled = false,
  onSelectSlot,
}: NodeSlotGridProps) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
      {Array.from({ length: capacity }, (_, idx) => {
        const slotNum = idx + 1;
        const occupant = occupiedMap.get(slotNum);
        const isSelf = occupant?.id === nodeId;
        const isOccupied = !!occupant;
        const isSelected = selectedSlot === slotNum;

        return (
          <button
            key={slotNum}
            type="button"
            disabled={disabled || isOccupied}
            title={
              disabled
                ? 'Resolve pending Fleet gate operation first'
                : isSelf
                  ? 'Current slot'
                  : occupant
                    ? `Occupied by ${occupant.name}`
                    : `Select U${slotNum}`
            }
            onClick={() => onSelectSlot(slotNum)}
            className={`flex h-12 flex-col items-center justify-center rounded-md border px-1 font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              disabled
                ? 'cursor-not-allowed border-border bg-surface-1 text-muted-foreground opacity-50'
                : isSelf
                  ? 'cursor-not-allowed border-neon-green/35 bg-neon-green/10 text-neon-green'
                  : isOccupied
                    ? 'cursor-not-allowed border-critical/30 bg-critical/10 text-critical/80'
                    : isSelected
                      ? 'border-primary bg-primary/15 font-semibold text-primary'
                      : 'border-border bg-surface-1 text-foreground hover:border-primary/50 hover:bg-surface-2'
            }`}
          >
            <span className="font-semibold">U{slotNum}</span>
            {isSelf && (
              <span className="max-w-full truncate text-xs font-normal">
                Here
              </span>
            )}
            {isOccupied && !isSelf && (
              <span className="max-w-full truncate text-xs font-normal opacity-80">
                {occupant.name}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
