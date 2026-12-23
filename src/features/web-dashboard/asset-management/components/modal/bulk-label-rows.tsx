'use client';

import { Cpu, LoaderCircle, QrCode, Server } from 'lucide-react';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';
import { ASSET_LIFECYCLE_COLOR } from '../../lib/constant';

export function BulkRackRow({
  rack,
  isChecked,
  atLimit,
  hasSessionQr,
  isAssigning,
  onToggle,
  onAssignQr,
}: {
  rack: AssetApiRack;
  isChecked: boolean;
  atLimit: boolean;
  hasSessionQr: boolean;
  isAssigning: boolean;
  onToggle: () => void;
  onAssignQr: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded px-2 py-2 transition-colors hover:bg-surface-2">
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          aria-label={`Select rack ${rack.name}`}
          checked={isChecked}
          disabled={!isChecked && atLimit}
          onChange={onToggle}
          className="size-4 shrink-0 accent-primary"
        />
        <Server
          className="size-4 shrink-0 text-entity-rack"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-xs font-medium ${rack.current_location ? 'border-green-500 bg-green-500/10 text-green-500' : 'border-border bg-surface-1 text-muted-foreground'}`}
            >
              {rack.current_location ? 'ACTIVE' : 'ARCHIVED'}
            </span>
            <div className="truncate font-mono text-xs font-semibold text-foreground">
              {rack.name}
            </div>
          </div>
          <div className="truncate font-mono text-xs tabular-nums text-muted-foreground">
            {rack.u_capacity}U{' '}
            {rack.current_location ? '· ' + rack.location_label : ''}
          </div>
        </div>
      </label>

      {hasSessionQr ? (
        <span className="shrink-0 rounded border border-neon-green/35 bg-neon-green/10 px-2 py-1 text-xs font-semibold text-neon-green">
          QR Ready
        </span>
      ) : (
        <button
          type="button"
          aria-label={`Assign QR to ${rack.name}`}
          disabled={isAssigning}
          onClick={onAssignQr}
          className="inline-flex min-h-7 shrink-0 items-center gap-1 rounded border border-border px-2.5 py-1 text-xs text-primary transition-colors hover:border-primary/50 hover:bg-surface-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          {isAssigning ? (
            <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
          ) : (
            <QrCode className="size-3" aria-hidden="true" />
          )}
          Assign QR
        </button>
      )}
    </div>
  );
}

export function BulkNodeRow({
  node,
  isChecked,
  atLimit,
  hasSessionQr,
  isAssigning,
  onToggle,
  onAssignQr,
}: {
  node: AssetApiAsset;
  isChecked: boolean;
  atLimit: boolean;
  hasSessionQr: boolean;
  isAssigning: boolean;
  onToggle: () => void;
  onAssignQr: () => void;
}) {
  const isRetired = node.lifecycle_state === 'RETIRED';

  return (
    <div
      className={`flex items-center justify-between gap-2 rounded px-2 py-2 transition-colors hover:bg-surface-2 ${
        isRetired ? 'opacity-65' : ''
      }`}
    >
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          aria-label={`Select node ${node.name}`}
          checked={isChecked}
          disabled={!isChecked && atLimit}
          onChange={onToggle}
          className="size-4 shrink-0 accent-primary"
        />
        <Cpu className="size-4 shrink-0 text-entity-node" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-xs font-medium ${node.current_placement || node.lifecycle_state === 'RETIRED' ? ASSET_LIFECYCLE_COLOR[node.lifecycle_state] : 'border-border bg-surface-1 text-muted-foreground'}`}
            >
              {node.current_placement || node.lifecycle_state === 'RETIRED'
                ? node.lifecycle_state
                : 'ARCHIVED'}
            </span>
            <span className="truncate font-mono text-xs font-semibold text-foreground">
              {node.name}
            </span>
          </div>
          <div className="truncate font-mono text-xs tabular-nums text-muted-foreground">
            {node.manufacturer_serial_number
              ? `SN ${node.manufacturer_serial_number}`
              : 'SN N/A'}
          </div>
        </div>
      </label>

      {hasSessionQr ? (
        <span className="shrink-0 rounded border border-neon-green/35 bg-neon-green/10 px-2 py-1 text-xs font-semibold text-neon-green">
          QR Ready
        </span>
      ) : (
        <button
          type="button"
          aria-label={`Assign QR to ${node.name}`}
          disabled={isAssigning || isRetired}
          onClick={onAssignQr}
          className="inline-flex min-h-7 shrink-0 items-center gap-1 rounded border border-border px-2.5 py-1 text-xs text-entity-node transition-colors hover:border-entity-node/50 hover:bg-surface-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          {isAssigning ? (
            <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
          ) : (
            <QrCode className="size-3" aria-hidden="true" />
          )}
          Assign QR
        </button>
      )}
    </div>
  );
}
