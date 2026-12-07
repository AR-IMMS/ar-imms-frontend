'use client';

import { Server } from 'lucide-react';
import type { RoomMapRack } from '@/types/asset-topology';

interface RoomPlacedRacksSectionProps {
  racks: RoomMapRack[];
  isLoading: boolean;
  onSelectRack: (_rackId: string) => void;
}

export function RoomPlacedRacksSection({
  racks,
  isLoading,
  onSelectRack,
}: RoomPlacedRacksSectionProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 font-bold text-xs text-muted-foreground border-b border-[#25304A]/70 pb-1">
        <Server className="size-3 text-emerald-400" />
        PLACED RACKS ({racks.length})
      </div>
      {isLoading ? (
        <div className="space-y-2" aria-busy="true">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-12 rounded-lg bg-white/5 light:bg-black/5 animate-pulse"
            />
          ))}
        </div>
      ) : racks.length === 0 ? (
        <div className="panel light:bg-secondary p-4 text-center text-xs text-muted-foreground">
          No racks placed in this room yet.
        </div>
      ) : (
        <ul className="space-y-1.5">
          {racks.map((rack) => (
            <li key={rack.rack_id}>
              <button
                type="button"
                onClick={() => onSelectRack(rack.rack_id)}
                className="panel light:bg-primary flex w-full items-center justify-between gap-3 p-3 text-left text-xs transition-colors duration-150 hover:border-cyan/40 hover:bg-cyan/5 hover:light:bg-primary/80"
              >
                <div className="min-w-0">
                  <div className="truncate font-mono font-semibold text-foreground/90 light:text-background">
                    {rack.name}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-muted-foreground/70 light:text-background/80">
                    {rack.location_label}
                  </div>
                </div>
                <div className="shrink-0 text-right font-mono text-[10px] tabular-nums text-muted-foreground/70 light:text-background/80">
                  <div>{rack.u_capacity}U</div>
                  <div>{rack.rotation}°</div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
