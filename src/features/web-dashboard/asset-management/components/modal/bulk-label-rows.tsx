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
    <div className="flex items-center justify-between gap-2 py-2 px-1.5 hover:bg-cyan/5 rounded transition-colors">
      <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
        <input
          type="checkbox"
          aria-label={`Select rack ${rack.name}`}
          checked={isChecked}
          disabled={!isChecked && atLimit}
          onChange={onToggle}
          className="accent-cyan size-3.5 shrink-0"
        />
        <Server className="size-3.5 text-cyan-ice shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="font-mono text-xs font-semibold text-foreground truncate">
            {rack.name}
          </div>
          <div className="font-mono text-[10px] text-muted-foreground tabular-nums truncate">
            {rack.u_capacity}U · {rack.location_label ?? 'Unplaced'}
          </div>
        </div>
      </label>

      {hasSessionQr ? (
        <span className="shrink-0 rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-400">
          QR Ready
        </span>
      ) : (
        <button
          type="button"
          aria-label={`Assign QR to ${rack.name}`}
          disabled={isAssigning}
          onClick={onAssignQr}
          className="shrink-0 inline-flex items-center gap-1 rounded border border-border px-2 py-1 font-mono text-[9px] text-cyan-ice hover:border-cyan/50 transition disabled:opacity-40"
        >
          {isAssigning ? (
            <LoaderCircle className="size-3 animate-spin" />
          ) : (
            <QrCode className="size-3" />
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
      className={`flex items-center justify-between gap-2 py-2 px-1.5 hover:bg-cyan/5 rounded transition-colors ${
        isRetired ? 'opacity-65' : ''
      }`}
    >
      <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
        <input
          type="checkbox"
          aria-label={`Select node ${node.name}`}
          checked={isChecked}
          disabled={!isChecked && atLimit}
          onChange={onToggle}
          className="accent-cyan size-3.5 shrink-0"
        />
        <Cpu className="size-3.5 text-emerald-400 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs font-semibold text-foreground truncate">
              {node.name}
            </span>
            <span
              className={`shrink-0 rounded border px-1 py-0.2 font-mono text-[8px] font-bold ${ASSET_LIFECYCLE_COLOR[node.lifecycle_state]}`}
            >
              {node.lifecycle_state}
            </span>
          </div>
          <div className="font-mono text-[10px] text-muted-foreground tabular-nums truncate">
            {node.current_placement
              ? `Placed · U${node.current_placement.u_position}`
              : 'Unplaced'}
            {node.manufacturer_serial_number
              ? ` · SN ${node.manufacturer_serial_number}`
              : ''}
          </div>
        </div>
      </label>

      {hasSessionQr ? (
        <span className="shrink-0 rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-400">
          QR Ready
        </span>
      ) : (
        <button
          type="button"
          aria-label={`Assign QR to ${node.name}`}
          disabled={isAssigning || isRetired}
          onClick={onAssignQr}
          className="shrink-0 inline-flex items-center gap-1 rounded border border-border px-2 py-1 font-mono text-[9px] text-emerald-400 hover:border-emerald-400/50 transition disabled:opacity-40"
        >
          {isAssigning ? (
            <LoaderCircle className="size-3 animate-spin" />
          ) : (
            <QrCode className="size-3" />
          )}
          Assign QR
        </button>
      )}
    </div>
  );
}
