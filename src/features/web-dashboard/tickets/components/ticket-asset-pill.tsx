'use client';

import type { ReactNode } from 'react';
import { Fan, Layers, Network, Server, Zap } from 'lucide-react';

export function AssetHardwareIcon({
  name,
  assetType,
  className = 'size-3.5 shrink-0',
}: {
  name?: string | null;
  assetType?: string | null;
  className?: string;
}) {
  const haystack = `${name ?? ''} ${assetType ?? ''}`.toLowerCase();
  if (/(ups|pdu|power|battery)/.test(haystack)) {
    return <Zap className={className} aria-hidden="true" />;
  }
  if (/(crac|cool|hvac|fan|chiller)/.test(haystack)) {
    return <Fan className={className} aria-hidden="true" />;
  }
  if (/(switch|sw-|router|tor|fw-|firewall|net)/.test(haystack)) {
    return <Network className={className} aria-hidden="true" />;
  }
  return <Server className={className} aria-hidden="true" />;
}

export function TicketAssetAnchorPill({
  name,
  assetType,
  extraCount = 0,
  className = '',
}: {
  name: string;
  assetType?: string | null;
  extraCount?: number;
  className?: string;
}) {
  const label = name.trim();
  if (!label) return null;

  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-1">
      <span
        title={label}
        className={`inline-flex max-w-[240px] min-w-0 items-center gap-1.5 rounded border border-entity-node/35 bg-entity-node/12 px-2 py-0.5 font-mono text-xs font-medium leading-4 text-entity-node ${className}`}
      >
        <AssetHardwareIcon
          name={label}
          assetType={assetType}
          className="size-3 shrink-0"
        />
        <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">
          {label}
        </span>
      </span>
      {extraCount > 0 ? (
        <span className="inline-flex shrink-0 items-center rounded border border-entity-node/30 bg-entity-node/10 px-1.5 py-0.5 font-mono text-xs font-medium leading-4 tabular-nums text-entity-node">
          +{extraCount}
        </span>
      ) : null}
    </span>
  );
}

export function TicketRackChip({
  rackLabel,
  uSlot,
}: {
  rackLabel: string | null | undefined;
  uSlot?: string | null;
}) {
  const rack = rackLabel?.trim();
  const slot = uSlot?.trim();
  if (!rack && !slot) return null;
  const display = [rack, slot].filter(Boolean).join(' · ');

  return (
    <span
      title={display}
      className="inline-flex max-w-[190px] min-w-0 items-center gap-1 rounded border border-entity-rack/35 bg-entity-rack/12 px-2 py-0.5 font-mono text-xs font-medium leading-4 text-entity-rack"
    >
      <Layers className="size-3 shrink-0" aria-hidden="true" />
      <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">
        {display}
      </span>
    </span>
  );
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function renderTextWithAssetChips(
  text: string,
  assetNames: readonly string[]
): ReactNode {
  const uniqueNames = Array.from(
    new Set(assetNames.map((n) => n.trim()).filter((n) => n.length >= 3))
  ).sort((a, b) => b.length - a.length);

  if (!text || uniqueNames.length === 0) {
    return text;
  }

  const pattern = new RegExp(
    `(${uniqueNames.map(escapeRegExp).join('|')})`,
    'g'
  );
  const parts = text.split(pattern);
  if (parts.length <= 1) {
    return text;
  }

  const nameSet = new Set(uniqueNames);
  return parts.map((part, index) => {
    if (nameSet.has(part)) {
      return (
        <span
          key={`${part}-${index}`}
          className="inline-flex items-center rounded border border-entity-node/35 bg-entity-node/12 px-1.5 py-0 font-mono text-xs font-semibold text-entity-node"
        >
          {part}
        </span>
      );
    }
    return part;
  });
}
