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
    <div className="flex max-h-[65vh] min-h-[28rem] flex-col justify-between gap-4 rounded-lg border border-border bg-surface-1 p-4">
      <div className="custom-scrollbar space-y-4 overflow-y-auto pr-1">
        <div>
          <div className="mb-2 font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Export format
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
                  className={`rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isSelected
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-surface-2 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono text-xs font-semibold">
                    <Icon className="size-4" aria-hidden="true" />
                    <span>{meta.label}</span>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {meta.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <dl className="divide-y divide-border rounded-lg border border-border bg-surface-2 text-xs">
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <dt className="text-muted-foreground">Selected targets</dt>
            <dd
              className={`font-semibold tabular-nums ${
                overLimit ? 'text-critical' : 'text-primary'
              }`}
            >
              {totalSelected} / {LABEL_EXPORT_MAX_TARGETS}
            </dd>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2 text-muted-foreground">
            <dt>Racks / Nodes</dt>
            <dd className="tabular-nums text-foreground">
              {selectedRacksCount} Racks · {selectedNodesCount} Nodes
            </dd>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2 text-muted-foreground">
            <dt>Session QR verified</dt>
            <dd className="tabular-nums text-foreground">
              {totalSelected - missingQrAssignableCount} / {totalSelected}
            </dd>
          </div>
        </dl>

        {missingQrAssignableCount > 0 && (
          <div className="space-y-2.5 rounded-lg border border-amber/35 bg-amber/10 p-3">
            <div className="flex items-start gap-2 text-xs text-amber">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                {missingQrAssignableCount} selected item(s) have no QR recorded.
                Please assign QRs to these items before exporting.
              </span>
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={onAssignMissingBatch}
              className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-amber/40 bg-amber/15 px-3 py-1.5 text-xs font-semibold text-amber transition-colors hover:bg-amber/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            >
              {isAssigningBatch ? (
                <LoaderCircle
                  className="size-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <QrCode className="size-3.5" aria-hidden="true" />
              )}
              {isAssigningBatch
                ? 'Assigning QR mappings…'
                : `Assign QR to ${missingQrAssignableCount} Selected`}
            </button>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Selected queue ({selectedItems.length})
          </div>
          {selectedItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
              Select at least 1 Rack or Node on the left.
            </div>
          ) : (
            <ul className="custom-scrollbar max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-surface-2 pr-1">
              {selectedItems.map((item) => (
                <li
                  key={`${item.type}:${item.id}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <span className="truncate font-mono text-foreground">
                    {item.name}
                  </span>
                  <span className="shrink-0 text-xs uppercase text-muted-foreground">
                    {item.type === 'rack' ? 'RACK' : 'NODE'}
                    {item.hasSessionQr ? ' · QR' : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* <p className="text-xs leading-relaxed text-muted-foreground">
          Node labels omit IP addresses. Selecting QR-mapped targets guarantees
          a single {LABEL_EXPORT_FORMAT_META[format].extension.toUpperCase()}{' '}
          printable pack.
        </p> */}

        {exportError && (
          <div className="rounded-lg border border-critical/40 bg-critical/10 p-3 text-xs text-critical">
            {exportError}
          </div>
        )}

        {lastExportedFormat && !exportError && (
          <div className="flex items-center gap-2 rounded-lg border border-neon-green/35 bg-neon-green/10 p-3 text-xs text-neon-green">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span>
              Exported {lastExportedFormat.toUpperCase()} label pack
              successfully.
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={
          totalSelected === 0 ||
          overLimit ||
          isBusy ||
          missingQrAssignableCount > 0
        }
        onClick={onExport}
        className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
      >
        {isExporting ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="size-4" aria-hidden="true" />
        )}
        <span>
          {isExporting
            ? `Exporting ${format.toUpperCase()}…`
            : `Export & Download ${format.toUpperCase()}`}
        </span>
      </button>
    </div>
  );
}
