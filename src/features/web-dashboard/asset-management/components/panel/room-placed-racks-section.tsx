'use client';

import { Server } from 'lucide-react';
import type { RoomMapRack } from '@/types/asset-topology';
import { DetailSection } from './detail-section';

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
    <DetailSection
      title="Placed racks"
      icon={<Server className="size-3.5 text-entity-rack" />}
      count={racks.length}
    >
      {isLoading ? (
        <div className="space-y-2 p-3.5" aria-busy="true">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-12 animate-pulse rounded-md bg-surface-2"
            />
          ))}
        </div>
      ) : racks.length === 0 ? (
        <div className="p-4 text-center text-xs text-muted-foreground">
          No racks placed in this room yet.
        </div>
      ) : (
        <ul className="custom-scrollbar max-h-64 divide-y divide-border overflow-y-auto">
          {racks.map((rack) => (
            <li key={rack.rack_id}>
              <button
                type="button"
                onClick={() => onSelectRack(rack.rack_id)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-foreground">
                    {rack.name}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-muted-foreground">
                    {rack.location_label}
                  </div>
                </div>
                <div className="shrink-0 text-right font-mono text-xs tabular-nums text-muted-foreground">
                  <div className="font-semibold text-foreground">
                    {rack.u_capacity}U
                  </div>
                  <div>{rack.rotation}°</div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </DetailSection>
  );
}
