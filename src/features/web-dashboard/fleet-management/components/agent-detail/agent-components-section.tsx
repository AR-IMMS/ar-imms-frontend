'use client';

import { useMemo } from 'react';
import { Boxes } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import type {
  FleetComponentKind,
  FleetComponentRef,
} from '@/types/fleet-config';
import { FLEET_COMPONENT_KIND_ORDER } from '../../lib/fleet-ui-constants';
import { FleetComponentKindBadge } from '../shared/fleet-status-badge';

interface AgentComponentsSectionProps {
  items: FleetComponentRef[];
  hash?: string;
  complete: boolean;
}

export function AgentComponentsSection({
  items,
  hash,
  complete,
}: AgentComponentsSectionProps) {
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

  return (
    <DetailSection
      title="Available Components"
      count={items.length}
      icon={<Boxes className="size-3.5 text-primary" strokeWidth={1.8} />}
      rightSlot={
        <div className="flex flex-wrap items-center gap-2">
          {hash ? (
            <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
              <span>Hash:</span>
              <CopyableUserId value={hash} size="xs" />
            </span>
          ) : null}
          <span
            className={`rounded border px-2 py-0.5 font-mono text-xs font-medium ${
              complete
                ? 'border-neon-green/35 bg-neon-green/10 text-neon-green'
                : 'border-amber/35 bg-amber/10 text-amber'
            }`}
          >
            {complete ? 'Complete' : 'Partial'}
          </span>
        </div>
      }
    >
      {items.length === 0 ? (
        <div className="px-3.5 py-3 text-xs text-muted-foreground">
          No components reported by this agent.
        </div>
      ) : (
        <div className="divide-y divide-border text-xs">
          {grouped.map((group) => (
            <div
              key={group.kind}
              className="grid grid-cols-12 space-y-2 px-3.5 py-2.5"
            >
              <div className="col-span-2 flex items-center justify-start font-medium text-foreground">
                <FleetComponentKindBadge kind={group.kind} />
              </div>
              <div className="col-span-9 text-foreground">
                <div className="flex flex-wrap gap-1">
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
              </div>
              <div className="col-span-1 flex items-center justify-end">
                <span className="font-mono text-xs tabular-nums text-muted-foreground pr-3">
                  {group.types.length}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </DetailSection>
  );
}
