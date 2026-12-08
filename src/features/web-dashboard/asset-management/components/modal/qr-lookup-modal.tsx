'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Cpu,
  QrCode,
  Search,
  Server,
} from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useQrResolutionQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { useAssetStore } from '../../hooks/useAssetStore';
import { ASSET_LIFECYCLE_COLOR, RACK_ROTATION_LABEL } from '../../lib/constant';
import {
  isQrTargetTypeAsset,
  isQrTargetTypeRack,
} from '../../lib/utils/qr-label';
import { formatCellLabel } from '../../lib/utils/room-grid';

export default function QrLookupModal() {
  const isOpen = useAssetStore((s) => s.qrLookupModalOpen);
  const setQrLookupModalOpen = useAssetStore((s) => s.setQrLookupModalOpen);

  if (!isOpen) return null;

  return <QrLookupContent onClose={() => setQrLookupModalOpen(false)} />;
}

function QrLookupContent({ onClose }: { onClose: () => void }) {
  const setQrMapping = useAssetStore((s) => s.setQrMapping);
  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setSelectedAssetId = useAssetStore((s) => s.setSelectedAssetId);
  const setSelectedNodeCode = useAssetStore((s) => s.setSelectedNodeCode);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );

  const [inputValue, setInputValue] = useState('');
  const [submittedValue, setSubmittedValue] = useState('');

  const racksQuery = useRackListQuery({}, true);
  const resolutionQuery = useQrResolutionQuery(
    submittedValue,
    submittedValue.length > 0
  );

  const resolution = resolutionQuery.data?.data ?? null;

  useEffect(() => {
    if (resolution && submittedValue) {
      setQrMapping({
        target_type: resolution.target_type,
        target_id: resolution.target_id,
        qr_value: submittedValue,
        active: true,
      });
    }
  }, [resolution, submittedValue, setQrMapping]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    if (trimmed === submittedValue) {
      void resolutionQuery.refetch();
      return;
    }
    setSubmittedValue(trimmed);
  };

  const handleOpenInWorkspace = () => {
    if (!resolution) return;

    if (isQrTargetTypeRack(resolution)) {
      const rack = resolution.target;
      if (rack.current_location?.room_id) {
        setSelectedRoomId(rack.current_location.room_id);
        setIsUnmappedDrawerOpen(false);
      } else {
        setIsUnmappedDrawerOpen(true);
      }
      setSelectedAssetId(null);
      setSelectedNodeCode(null);
      setSelectedRackId(rack.id);
      setActivePanelType('rack');
      onClose();
      return;
    }

    if (isQrTargetTypeAsset(resolution)) {
      const node = resolution.target;
      const placedRackId = node.current_placement?.rack_id ?? null;
      const placedRack = placedRackId
        ? racksQuery.data?.data.find((r) => r.id === placedRackId)
        : undefined;

      if (placedRack?.current_location?.room_id) {
        setSelectedRoomId(placedRack.current_location.room_id);
        setIsUnmappedDrawerOpen(false);
      } else if (!placedRackId) {
        setIsUnmappedDrawerOpen(true);
      }
      setSelectedRackId(placedRackId);
      setSelectedAssetId(node.id);
      setSelectedNodeCode(node.id);
      setActivePanelType('node');
      onClose();
    }
  };

  const isNotFound =
    resolutionQuery.isError &&
    isApiError(resolutionQuery.error) &&
    resolutionQuery.error.status === 404;

  return (
    <ModalLayout
      onClose={onClose}
      eyebrow="ASSET IDENTIFICATION // LOOKUP"
      title="QR Lookup & Resolution"
      maxWidth="max-w-lg"
    >
      <div className="space-y-5 p-6">
        <form onSubmit={handleSubmit} className="space-y-2">
          <label
            htmlFor="qr-lookup-input"
            className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground"
          >
            QR value
          </label>
          <div className="flex items-center gap-2">
            <input
              id="qr-lookup-input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              autoFocus
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Paste scanned or generated QR value…"
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || resolutionQuery.isFetching}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            >
              <Search className="size-3.5" aria-hidden="true" />
              Resolve QR
            </button>
          </div>
        </form>

        {!submittedValue && (
          <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-1 p-5 text-xs text-muted-foreground">
            <QrCode
              className="mt-0.5 size-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              Paste any active server QR value from a Rack or Node label to
              verify its current placement and jump straight to its detail
              panel.
            </span>
          </div>
        )}

        {submittedValue && resolutionQuery.isFetching && (
          <div
            className="animate-pulse space-y-2.5 rounded-lg border border-border bg-surface-1 p-5"
            aria-busy="true"
          >
            <div className="h-4 w-32 rounded bg-surface-2" />
            <div className="h-6 w-56 rounded bg-surface-2" />
            <div className="h-4 w-44 rounded bg-surface-2" />
          </div>
        )}

        {submittedValue &&
          !resolutionQuery.isFetching &&
          resolutionQuery.isError && (
            <div className="flex items-start gap-3 rounded-lg border border-critical/35 bg-critical/10 p-4">
              <AlertCircle
                className="mt-0.5 size-5 shrink-0 text-critical"
                aria-hidden="true"
              />
              <div className="space-y-1 text-xs">
                <div className="font-mono font-semibold text-critical">
                  {isNotFound
                    ? 'QR code not found or inactive'
                    : 'Could not resolve QR code'}
                </div>
                <p className="text-muted-foreground">
                  {isNotFound
                    ? 'This QR value is unknown or has been deactivated or replaced.'
                    : 'Check your connection and try resolving again.'}
                </p>
              </div>
            </div>
          )}

        {submittedValue && !resolutionQuery.isFetching && resolution && (
          <div className="space-y-4 rounded-lg border border-border bg-surface-1 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                {isQrTargetTypeRack(resolution) ? (
                  <Server
                    className="size-5 shrink-0 text-entity-rack"
                    aria-hidden="true"
                  />
                ) : (
                  <Cpu
                    className="size-5 shrink-0 text-entity-node"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-xs font-semibold uppercase ${
                        isQrTargetTypeRack(resolution)
                          ? 'border-entity-rack/30 bg-entity-rack/10 text-entity-rack'
                          : 'border-entity-node/30 bg-entity-node/10 text-entity-node'
                      }`}
                    >
                      {isQrTargetTypeRack(resolution) ? 'RACK' : 'NODE'}
                    </span>
                    {isQrTargetTypeAsset(resolution) && (
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-xs font-semibold ${ASSET_LIFECYCLE_COLOR[resolution.target.lifecycle_state]}`}
                      >
                        {resolution.target.lifecycle_state}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 truncate text-base font-semibold text-foreground">
                    {resolution.target.name}
                  </div>
                </div>
              </div>
            </div>

            <dl className="divide-y divide-border rounded-md border border-border bg-surface-2 text-xs">
              <div className="flex items-center justify-between gap-3 px-3 py-2">
                <dt className="font-mono text-muted-foreground">Target ID</dt>
                <dd>
                  <CopyableUserId value={resolution.target_id} />
                </dd>
              </div>

              {isQrTargetTypeRack(resolution) ? (
                <>
                  <div className="flex items-center justify-between gap-3 px-3 py-2">
                    <dt className="font-mono text-muted-foreground">
                      Capacity
                    </dt>
                    <dd className="font-mono tabular-nums text-foreground">
                      {resolution.target.u_capacity}U
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-3 py-2">
                    <dt className="font-mono text-muted-foreground">
                      Location
                    </dt>
                    <dd className="font-mono tabular-nums text-foreground">
                      {resolution.target.current_location
                        ? [
                            resolution.target.location_label,
                            formatCellLabel(
                              resolution.target.current_location.column,
                              resolution.target.current_location.row
                            ),
                            RACK_ROTATION_LABEL[
                              resolution.target.current_location.rotation
                            ],
                          ]
                            .filter(Boolean)
                            .join(' · ')
                        : 'Unplaced (in Unmapped rail)'}
                    </dd>
                  </div>
                </>
              ) : isQrTargetTypeAsset(resolution) ? (
                <div className="flex items-center justify-between gap-3 px-3 py-2">
                  <dt className="font-mono text-muted-foreground">Placement</dt>
                  <dd className="font-mono tabular-nums text-foreground">
                    {resolution.target.current_placement
                      ? `U${resolution.target.current_placement.u_position} · ${
                          racksQuery.data?.data.find(
                            (r) =>
                              r.id ===
                              resolution.target.current_placement?.rack_id
                          )?.name ??
                          `Rack ${resolution.target.current_placement.rack_id}`
                        }`
                      : 'Unplaced (in Unmapped rail)'}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="flex justify-center border-t border-border pt-3">
              <button
                type="button"
                onClick={handleOpenInWorkspace}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Open in workspace
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalLayout>
  );
}
