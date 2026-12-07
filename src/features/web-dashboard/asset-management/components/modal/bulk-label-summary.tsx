'use client';

import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileImage,
  FileText,
  LoaderCircle,
  QrCode,
} from 'lucide-react';
import type { LabelFormat } from '@/types/assets';
import {
  LABEL_EXPORT_FORMATS,
  LABEL_EXPORT_FORMAT_META,
  LABEL_EXPORT_MAX_TARGETS,
} from '../../lib/constant';

export interface SelectedExportItem {
  type: 'rack' | 'asset';
  id: string;
  name: string;
  hasSessionQr: boolean;
  isRetired?: boolean;
}

interface BulkLabelSummaryProps {
  format: LabelFormat;
  selectedRacksCount: number;
  selectedNodesCount: number;
  selectedItems: SelectedExportItem[];
  missingQrAssignableCount: number;
  isAssigningBatch: boolean;
  isExporting: boolean;
  exportError: string | null;
  lastExportedFormat: LabelFormat | null;
  onChangeFormat: (_format: LabelFormat) => void;
  onAssignMissingBatch: () => void;
  onExport: () => void;
}

export function BulkLabelSummary({
  format,
  selectedRacksCount,
  selectedNodesCount,
  selectedItems,
  missingQrAssignableCount,
  isAssigningBatch,
  isExporting,
  exportError,
  lastExportedFormat,
  onChangeFormat,
  onAssignMissingBatch,
  onExport,
}: BulkLabelSummaryProps) {
  const totalSelected = selectedRacksCount + selectedNodesCount;
  const overLimit = totalSelected > LABEL_EXPORT_MAX_TARGETS;
  const isBusy = isExporting || isAssigningBatch;

  return (
    <div className="panel p-4 flex flex-col justify-between gap-4 min-h-[28rem] max-h-[65vh]">
      <div className="space-y-4 overflow-y-auto custom-scrollbar pr-1">
        <div>
          <div className="label-mono text-[10px] text-muted-foreground mb-2">
            EXPORT FORMAT
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {LABEL_EXPORT_FORMATS.map((fmt) => {
              const meta = LABEL_EXPORT_FORMAT_META[fmt];
              const Icon = fmt === 'pdf' ? FileText : FileImage;
              const isSelected = format === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  aria-pressed={isSelected}
                  disabled={isBusy}
                  onClick={() => onChangeFormat(fmt)}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-cyan bg-cyan/10 text-cyan'
                      : 'border-border bg-surface-1 text-muted-foreground hover:border-cyan/35 hover:text-foreground'
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono text-xs font-bold">
                    <Icon className="size-4" />
                    <span>{meta.label}</span>
                  </div>
                  <div className="mt-1 text-[10px] text-muted-foreground">
                    {meta.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-border/50 bg-background/50 p-3.5 space-y-2 font-mono text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Selected targets</span>
            <span
              className={`font-bold tabular-nums ${
                overLimit ? 'text-critical' : 'text-cyan-ice'
              }`}
            >
              {totalSelected} / {LABEL_EXPORT_MAX_TARGETS}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Racks / Nodes</span>
            <span className="tabular-nums text-foreground">
              {selectedRacksCount} Racks · {selectedNodesCount} Nodes
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Session QR verified</span>
            <span className="tabular-nums text-foreground">
              {totalSelected - missingQrAssignableCount} / {totalSelected}
            </span>
          </div>
        </div>

        {missingQrAssignableCount > 0 && (
          <div className="rounded-xl border border-amber/35 bg-amber/5 p-3 space-y-2.5">
            <div className="flex items-start gap-2 text-[11px] text-amber">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <span>
                {missingQrAssignableCount} selected item(s) have no QR recorded
                in this session. Backend requires an active QR mapping for every
                exported target.
              </span>
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={onAssignMissingBatch}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber/40 bg-amber/15 px-3 py-1.5 font-mono text-xs font-semibold text-amber hover:bg-amber/25 transition disabled:opacity-40"
            >
              {isAssigningBatch ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <QrCode className="size-3.5" />
              )}
              {isAssigningBatch
                ? 'ASSIGNING QR MAPPINGS...'
                : `Assign QR to ${missingQrAssignableCount} Selected`}
            </button>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="label-mono text-[10px] text-muted-foreground">
            SELECTED QUEUE ({selectedItems.length})
          </div>
          {selectedItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border/50 p-4 text-center font-mono text-xs text-muted-foreground">
              Select at least 1 Rack or Node on the left.
            </div>
          ) : (
            <ul className="max-h-32 overflow-y-auto custom-scrollbar space-y-1 pr-1">
              {selectedItems.map((item) => (
                <li
                  key={`${item.type}:${item.id}`}
                  className="flex items-center justify-between gap-2 rounded border border-border/40 bg-background/40 px-2.5 py-1.5 font-mono text-[11px]"
                >
                  <span className="truncate text-foreground">{item.name}</span>
                  <span className="shrink-0 text-[9px] uppercase text-muted-foreground">
                    {item.type === 'rack' ? 'RACK' : 'NODE'}
                    {item.hasSessionQr ? ' · QR' : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Node labels omit IP addresses. Selecting QR-mapped targets guarantees
          a single {LABEL_EXPORT_FORMAT_META[format].extension.toUpperCase()}{' '}
          printable pack.
        </p>

        {exportError && (
          <div className="rounded-xl border border-critical/40 bg-critical/5 p-3 text-xs text-critical">
            {exportError}
          </div>
        )}

        {lastExportedFormat && !exportError && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 flex items-center gap-2 text-xs text-emerald-400">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>
              Exported {lastExportedFormat.toUpperCase()} label pack
              successfully.
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={totalSelected === 0 || overLimit || isBusy}
        onClick={onExport}
        className="w-full rounded-lg px-4 py-3 font-mono text-xs font-bold bg-gradient-to-r from-cyan to-electric text-slate-950 hover:brightness-110 transition inline-flex items-center justify-center gap-2 disabled:opacity-40"
      >
        {isExporting ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <Download className="size-4" />
        )}
        <span>
          {isExporting
            ? `EXPORTING ${format.toUpperCase()}...`
            : `Export & Download ${format.toUpperCase()}`}
        </span>
      </button>
    </div>
  );
}
