'use client';

import { useMemo } from 'react';
import type {
  FleetComponentKind,
  FleetComponentRef,
} from '@/types/fleet-config';
import { FLEET_COMPONENT_KIND_ORDER } from '../../lib/fleet-ui-constants';
import { FleetComponentKindBadge } from './fleet-status-badge';

interface FleetComponentGroupsProps {
  items: FleetComponentRef[];
  emptyLabel?: string;
}

/**
 * Renders OTel Collector component references grouped by kind in a compact 12-column CAD grid.
 */
export function FleetComponentGroups({
  items,
  emptyLabel = 'No component requirements recorded.',
}: FleetComponentGroupsProps) {
  const grouped = useMemo(() => {
    const map = new Map<FleetComponentKind, string[]>();
    for (const kind of FLEET_COMPONENT_KIND_ORDER) {
      map.set(kind, []);
    }
    for (const item of items) {
      const bucket = map.get(item.kind) ?? [];
      bucket.push(item.type);
      map.set(item.kind, bucket);
    }
    return FLEET_COMPONENT_KIND_ORDER.map((kind) => ({
      kind,
      types: Array.from(new Set(map.get(kind) ?? [])),
    })).filter((group) => group.types.length > 0);
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="px-3.5 py-3 text-xs text-muted-foreground">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="divide-y divide-border text-xs">
      {grouped.map((group) => (
        <div
          key={group.kind}
          className="grid grid-cols-12 items-start gap-2 px-3.5 py-2.5"
        >
          <div className="col-span-3 flex items-center justify-start sm:col-span-2">
            <FleetComponentKindBadge kind={group.kind} />
          </div>
          <div className="col-span-8 flex flex-wrap gap-1 sm:col-span-9">
            {group.types.map((type) => (
              <span
                key={`${group.kind}:${type}`}
                title={`${group.kind}/${type}`}
                className="rounded border border-border bg-background px-2 py-0.5 text-xs text-foreground"
              >
                {type}
              </span>
            ))}
          </div>
          <div className="col-span-1 flex items-center justify-end">
            <span className="font-mono text-xs tabular-nums text-muted-foreground pr-2">
              {group.types.length}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
