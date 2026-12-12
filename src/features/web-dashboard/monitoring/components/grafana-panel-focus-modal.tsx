'use client';

import ModalLayout from '@/components/layout/modal-layout';

interface GrafanaPanelFocusModalProps {
  title: string;
  src: string;
  scopeBadgeLabel: string;
  timeRangeLabel: string;
  refreshLabel: string;
  onClose: () => void;
}

/** Expanded full-resolution Grafana panel dialog using Blueprint CAD ModalLayout. */
export function GrafanaPanelFocusModal({
  title,
  src,
  scopeBadgeLabel,
  timeRangeLabel,
  refreshLabel,
  onClose,
}: GrafanaPanelFocusModalProps) {
  return (
    <ModalLayout title={title} onClose={onClose} maxWidth="max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2 px-6 py-2 font-mono text-xs text-muted-foreground tabular-nums">
        <span>{scopeBadgeLabel}</span>
        <span>
          Window: {timeRangeLabel} · Auto-refresh: {refreshLabel}
        </span>
      </div>
      <div className="h-[72vh] min-h-[460px] w-full bg-surface-2">
        <iframe
          src={src}
          title={`${title} (expanded)`}
          className="block h-full w-full border-0"
        />
      </div>
    </ModalLayout>
  );
}
