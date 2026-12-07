'use client';

import {
  Download,
  FileImage,
  FileText,
  LoaderCircle,
  QrCode,
} from 'lucide-react';
import Image from 'next/image';
import CopyableUserId from '@/components/common/copyable-user-id';
import type { LabelFormat } from '@/types/assets';
import { QR_RENDER_OPTIONS } from '../../lib/constant';

interface QrPreviewCardProps {
  qrValue: string | null;
  qrDataUrl: string;
}

export function QrPreviewCard({ qrValue, qrDataUrl }: QrPreviewCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-border bg-white p-4 shadow-sm">
      {qrValue && qrDataUrl ? (
        <Image
          src={qrDataUrl}
          alt={`QR mapping ${qrValue}`}
          width={QR_RENDER_OPTIONS.width}
          height={QR_RENDER_OPTIONS.width}
          unoptimized
          className="aspect-square w-full"
        />
      ) : qrValue ? (
        <div className="flex aspect-square items-center justify-center text-slate-600">
          <LoaderCircle className="size-8 animate-spin" aria-hidden="true" />
        </div>
      ) : (
        <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-slate-700">
          <QrCode className="size-9 text-slate-500" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold">
            No QR loaded in session
          </span>
          <span className="text-xs leading-relaxed text-slate-600">
            Generate a server QR token to preview and download PNG.
          </span>
        </div>
      )}

      <div className="mt-3 border-t border-slate-200 pt-2.5 text-center">
        <div className="font-mono text-xs font-medium uppercase tracking-wider text-slate-600">
          QR Value
        </div>
        {qrValue ? (
          <div className="mt-1 flex justify-center text-slate-900">
            <CopyableUserId value={qrValue} />
          </div>
        ) : (
          <div className="mt-1 font-mono text-xs text-slate-500">
            Not generated yet
          </div>
        )}
      </div>
    </div>
  );
}

export function QrExportActions({
  hasPng,
  isPending,
  onDownloadPng,
  onExportLabel,
}: {
  hasPng: boolean;
  isPending: boolean;
  onDownloadPng: () => void;
  onExportLabel: (_format: LabelFormat) => void;
}) {
  return (
    <div className="space-y-2 border-t border-border pt-3">
      <div className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Export &amp; Download
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!hasPng || isPending}
          onClick={onDownloadPng}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-1 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <Download className="size-3.5" aria-hidden="true" />
          Download PNG
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => onExportLabel('pdf')}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-1 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <FileText className="size-3.5" aria-hidden="true" />
          Export PDF
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => onExportLabel('svg')}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-1 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <FileImage className="size-3.5" aria-hidden="true" />
          Export SVG
        </button>
      </div>
    </div>
  );
}
