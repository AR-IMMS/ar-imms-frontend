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
import { useActiveQrMapping } from '../../hooks/useActiveQrMapping';
import { useAssetStore } from '../../hooks/useAssetStore';
import { QR_PNG_FILENAME_PREFIX, QR_RENDER_OPTIONS } from '../../lib/constant';
import {
  buildLabelExportFilename,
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

  const { mapping } = useActiveQrMapping(apiTargetType, target.id);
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
      <div className="custom-scrollbar grid gap-6 overflow-y-auto p-6 md:grid-cols-[240px_1fr]">
        <QrPreviewCard qrValue={qrValue} qrDataUrl={qrDataUrl} />

        <div className="space-y-4">
          <dl className="divide-y divide-border rounded-lg border border-border bg-surface-1 text-xs">
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
              <dt className="font-bold text-muted-foreground">Target</dt>
              <dd className="rounded border border-entity-rack/30 bg-entity-rack/10 px-2 py-0.5 font-mono font-semibold uppercase text-entity-rack">
                {target.type}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <dt className="font-bold text-muted-foreground">Name</dt>
              <dd className="truncate font-mono font-semibold text-foreground">
                {target.name}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <dt className="text-muted-foreground font-bold">ID</dt>
              <dd>
                <CopyableUserId value={target.id} />
              </dd>
            </div>
          </dl>

          <div className="flex items-start gap-2.5 rounded-lg border border-amber/30 bg-amber/10 p-3.5 text-xs text-foreground">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0 text-amber"
              aria-hidden="true"
            />
            <span>
              Server assigns an immutable token encoding the raw QR value.
              Generating again automatically replaces and deactivates any
              previously printed QR for this target.
            </span>
          </div>

          {target.isRetired && (
            <div className="rounded-lg border border-critical/30 bg-critical/10 p-3 text-xs text-critical">
              Retired {target.type === 'rack' ? 'racks' : 'nodes'} cannot be
              assigned a new QR mapping.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isPending || Boolean(target.isRetired)}
              onClick={handleAssign}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            >
              {isAssignPending ? (
                <LoaderCircle
                  className="size-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : qrValue ? (
                <RefreshCw className="size-3.5" aria-hidden="true" />
              ) : (
                <QrCode className="size-3.5" aria-hidden="true" />
              )}
              {isAssignPending
                ? 'Assigning…'
                : qrValue
                  ? 'Replace QR'
                  : 'Generate QR'}
            </button>

            {confirmDeactivate ? (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-critical/40 bg-critical/10 px-3 py-1.5">
                <span className="text-xs font-medium text-critical">
                  Invalidate active QR?
                </span>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleDeactivate}
                  className="rounded-md bg-destructive px-2.5 py-1 text-xs font-medium text-destructive-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                >
                  {isDeactivatePending ? 'Deactivating…' : 'Confirm Deactivate'}
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setConfirmDeactivate(false)}
                  className="rounded px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isPending}
                onClick={() => setConfirmDeactivate(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-critical/40 px-3 py-2 text-xs font-medium text-critical transition-colors hover:bg-critical/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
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

          <div className="flex items-center gap-2 rounded-lg border border-neon-green/30 bg-neon-green/10 p-3 text-xs text-foreground">
            <ShieldCheck
              className="size-4 shrink-0 text-neon-green"
              aria-hidden="true"
            />
            Encodes the raw server QR value only — no tokens or asset IP data.
          </div>
        </div>
      </div>
    </ModalLayout>
  );
}
