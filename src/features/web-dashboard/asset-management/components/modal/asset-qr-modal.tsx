'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  LoaderCircle,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import QRCode from 'qrcode';
import { toast } from 'sonner';
import CopyableUserId from '@/components/common/copyable-user-id';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useAssignAssetQrMutation,
  useAssignRackQrMutation,
  useDeactivateAssetQrMutation,
  useDeactivateRackQrMutation,
  useExportAssetLabelsMutation,
} from '@/hooks/asset/use-asset-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { LabelFormat, MarkerTargetType } from '@/types/assets';
import { useAssetStore } from '../../hooks/useAssetStore';
import { QR_PNG_FILENAME_PREFIX, QR_RENDER_OPTIONS } from '../../lib/constant';
import {
  buildLabelExportFilename,
  buildQrTargetKey,
  toApiQrTargetType,
  triggerBlobDownload,
  triggerDataUrlDownload,
} from '../../lib/utils/qr-label';
import { QrExportActions, QrPreviewCard } from './qr-preview-card';

export interface AssetQrTarget {
  id: string;
  type: MarkerTargetType;
  code: string;
  name: string;
  isRetired?: boolean;
}

export default function AssetQrModal({
  target,
  onClose,
}: {
  target: AssetQrTarget;
  onClose: () => void;
}) {
  const apiTargetType = toApiQrTargetType(target.type);
  const targetKey = buildQrTargetKey(apiTargetType, target.id);

  const mapping = useAssetStore((s) => s.qrMappings[targetKey] ?? null);
  const setQrMapping = useAssetStore((s) => s.setQrMapping);
  const removeQrMapping = useAssetStore((s) => s.removeQrMapping);

  const assignAssetQr = useAssignAssetQrMutation();
  const assignRackQr = useAssignRackQrMutation();
  const deactivateAssetQr = useDeactivateAssetQrMutation();
  const deactivateRackQr = useDeactivateRackQrMutation();
  const exportLabels = useExportAssetLabelsMutation();

  const [qrResult, setQrResult] = useState<{
    value: string;
    dataUrl: string;
  } | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  const qrValue = mapping?.active ? mapping.qr_value : null;
  const qrDataUrl =
    qrValue && qrResult?.value === qrValue ? qrResult.dataUrl : '';

  const isAssignPending = assignAssetQr.isPending || assignRackQr.isPending;
  const isDeactivatePending =
    deactivateAssetQr.isPending || deactivateRackQr.isPending;
  const isPending =
    isAssignPending || isDeactivatePending || exportLabels.isPending;

  useEffect(() => {
    if (!qrValue) return;
    let cancelled = false;

    void QRCode.toDataURL(qrValue, QR_RENDER_OPTIONS)
      .then((dataUrl) => {
        if (!cancelled) setQrResult({ value: qrValue, dataUrl });
      })
      .catch(() => {
        if (!cancelled) setQrResult(null);
      });

    return () => {
      cancelled = true;
    };
  }, [qrValue]);

  const handleAssign = () => {
    if (isPending || target.isRetired) return;
    setConfirmDeactivate(false);

    if (apiTargetType === 'rack') {
      assignRackQr.mutate(target.id, {
        onSuccess: (res) => {
          setQrMapping(res.data);
          toast.success(`QR mapping assigned to rack "${target.name}".`);
        },
      });
      return;
    }

    assignAssetQr.mutate(target.id, {
      onSuccess: (res) => {
        setQrMapping(res.data);
        toast.success(`QR mapping assigned to node "${target.name}".`);
      },
    });
  };

  const handleDeactivate = () => {
    if (isPending) return;

    const onSuccess = () => {
      removeQrMapping(apiTargetType, target.id);
      setConfirmDeactivate(false);
      toast.success(`QR mapping deactivated for "${target.name}".`);
    };

    const onError = (error: unknown) => {
      if (isApiError(error) && error.status === 404) {
        removeQrMapping(apiTargetType, target.id);
        setConfirmDeactivate(false);
      }
    };

    if (apiTargetType === 'rack') {
      deactivateRackQr.mutate(target.id, { onSuccess, onError });
      return;
    }

    deactivateAssetQr.mutate(target.id, { onSuccess, onError });
  };

  const handleExportLabel = (format: LabelFormat) => {
    if (isPending) return;
    const payload =
      apiTargetType === 'rack'
        ? { rack_ids: [target.id] }
        : { asset_ids: [target.id] };

    exportLabels.mutate(
      { format, payload },
      {
        onSuccess: (blob) => {
          const stem = `${target.type}-${target.name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-')}`;
          triggerBlobDownload(blob, buildLabelExportFilename(format, stem));
          toast.success(`Exported ${format.toUpperCase()} label.`);
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={isPending ? () => undefined : onClose}
      eyebrow="ASSET IDENTIFICATION"
      title={`${target.type.toUpperCase()} QR · ${target.name}`}
      isPending={isPending}
      maxWidth="max-w-2xl"
    >
      <div className="grid gap-6 overflow-y-auto p-6 md:grid-cols-[240px_1fr]">
        <QrPreviewCard qrValue={qrValue} qrDataUrl={qrDataUrl} />

        <div className="space-y-4">
          <div className="panel light:bg-secondary p-3.5 space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground uppercase">Target</span>
              <span className="rounded border border-cyan/30 bg-cyan/10 px-2 py-0.5 text-[10px] font-bold text-cyan-ice uppercase">
                {target.type}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Name</span>
              <span className="font-semibold text-foreground truncate">
                {target.name}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">ID</span>
              <CopyableUserId value={target.id} />
            </div>
          </div>

          <div className="rounded-xl border border-amber/30 bg-amber/5 p-3.5 flex items-start gap-2.5 text-[11px] text-foreground/85">
            <AlertTriangle className="size-4 shrink-0 text-amber mt-0.5" />
            <span>
              Server assigns an immutable token encoding the raw QR value.
              Generating again automatically replaces and deactivates any
              previously printed QR for this target.
            </span>
          </div>

          {target.isRetired && (
            <div className="rounded-xl border border-critical/30 bg-critical/5 p-3 text-[11px] text-critical">
              Retired nodes cannot be assigned a new QR mapping.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isPending || Boolean(target.isRetired)}
              onClick={handleAssign}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan px-4 py-2 text-xs font-mono font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-40"
            >
              {isAssignPending ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : qrValue ? (
                <RefreshCw className="size-3.5" />
              ) : (
                <QrCode className="size-3.5" />
              )}
              {isAssignPending
                ? 'ASSIGNING...'
                : qrValue
                  ? 'Replace QR'
                  : 'Generate QR'}
            </button>

            {confirmDeactivate ? (
              <div className="flex items-center gap-2 rounded-lg border border-critical/40 bg-critical/10 px-2.5 py-1.5">
                <span className="font-mono text-[10px] text-critical">
                  Invalidate active QR?
                </span>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleDeactivate}
                  className="rounded bg-red-500 px-2.5 py-1 font-mono text-[10px] font-semibold text-white hover:brightness-110 disabled:opacity-40"
                >
                  {isDeactivatePending
                    ? 'DEACTIVATING...'
                    : 'Confirm Deactivate'}
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setConfirmDeactivate(false)}
                  className="font-mono text-[10px] text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isPending}
                onClick={() => setConfirmDeactivate(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-critical/35 px-3 py-2 text-xs font-mono text-critical transition hover:bg-critical/10 disabled:opacity-40"
              >
                <Trash2 className="size-3.5" />
                Deactivate QR
              </button>
            )}
          </div>

          <QrExportActions
            hasPng={Boolean(qrDataUrl)}
            isPending={isPending}
            onDownloadPng={() =>
              qrDataUrl &&
              qrValue &&
              triggerDataUrlDownload(
                qrDataUrl,
                `${QR_PNG_FILENAME_PREFIX}-${qrValue}.png`
              )
            }
            onExportLabel={handleExportLabel}
          />

          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[10px] text-foreground/75">
            <ShieldCheck className="size-4 shrink-0 text-emerald-400" />
            Encodes the raw server QR value only — no tokens or asset IP data.
          </div>
        </div>
      </div>
    </ModalLayout>
  );
}
