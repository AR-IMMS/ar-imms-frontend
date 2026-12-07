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
    <div className="flex flex-col justify-between rounded-2xl border border-cyan/25 bg-white p-4 shadow-[0_0_30px_rgba(0,212,255,0.08)]">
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
        <div className="flex aspect-square items-center justify-center text-slate-500">
          <LoaderCircle className="size-8 animate-spin" />
        </div>
      ) : (
        <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-slate-600">
          <QrCode className="size-9 text-slate-400" />
          <span className="font-mono text-[11px] font-semibold">
            No QR loaded in session
          </span>
          <span className="text-[10px] leading-relaxed text-slate-500">
            Generate a server QR token to preview and download PNG.
          </span>
        </div>
      )}

      <div className="mt-3 border-t border-slate-200 pt-2.5 text-center">
        <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
          QR Value
        </div>
        {qrValue ? (
          <div className="mt-1 flex justify-center text-slate-900">
            <CopyableUserId value={qrValue} />
          </div>
        ) : (
          <div className="mt-1 font-mono text-[10px] text-slate-400">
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
    <div className="border-t border-border/40 pt-3 space-y-2">
      <div className="label-mono text-[10px] text-muted-foreground">
        EXPORT & DOWNLOAD
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!hasPng || isPending}
          onClick={onDownloadPng}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 font-mono text-xs text-foreground transition hover:border-cyan/40 disabled:opacity-40"
        >
          <Download className="size-3.5" />
          Download PNG
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => onExportLabel('pdf')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 font-mono text-xs text-cyan-ice transition hover:border-cyan/40 disabled:opacity-40"
        >
          <FileText className="size-3.5" />
          Export PDF
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => onExportLabel('svg')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 font-mono text-xs text-cyan-ice transition hover:border-cyan/40 disabled:opacity-40"
        >
          <FileImage className="size-3.5" />
          Export SVG
        </button>
      </div>
    </div>
  );
}
