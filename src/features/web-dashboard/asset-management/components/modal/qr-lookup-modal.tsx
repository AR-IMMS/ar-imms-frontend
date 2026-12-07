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
      <div className="p-6 space-y-5">
        <form onSubmit={handleSubmit} className="space-y-2">
          <label
            htmlFor="qr-lookup-input"
            className="label-mono text-[10px] text-muted-foreground light:font-bold uppercase"
          >
            QR value
          </label>
          <div className="flex items-center gap-2">
            <input
              id="qr-lookup-input"
              type="text"
              autoFocus
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Paste scanned or generated QR value..."
              className="flex-1 bg-background border border-[#25304A] text-foreground rounded-lg px-3 py-2 font-mono text-xs focus:outline-none focus:border-cyan"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || resolutionQuery.isFetching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan px-4 py-2 text-xs font-mono font-semibold text-slate-950 hover:brightness-110 transition disabled:opacity-40"
            >
              <Search className="size-3.5" />
              Resolve QR
            </button>
          </div>
        </form>

        {!submittedValue && (
          <div className="panel p-5 flex items-start gap-3 text-xs text-muted-foreground">
            <QrCode className="size-5 shrink-0 text-cyan-ice mt-0.5" />
            <span>
              Paste any active server QR value from a Rack or Node label to
              verify its current placement and jump straight to its detail
              panel.
            </span>
          </div>
        )}

        {submittedValue && resolutionQuery.isFetching && (
          <div className="panel p-5 space-y-2.5 animate-pulse" aria-busy="true">
            <div className="h-4 w-32 rounded bg-white/5 light:bg-black/5" />
            <div className="h-6 w-56 rounded bg-white/5 light:bg-black/5" />
            <div className="h-4 w-44 rounded bg-white/5 light:bg-black/5" />
          </div>
        )}

        {submittedValue &&
          !resolutionQuery.isFetching &&
          resolutionQuery.isError && (
            <div className="rounded-xl border border-critical/35 bg-critical/5 p-4 flex items-start gap-3">
              <AlertCircle className="size-5 shrink-0 text-critical mt-0.5" />
              <div className="space-y-1 text-xs">
                <div className="font-mono font-bold text-critical">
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
          <div className="panel p-4 space-y-4 border-cyan/30">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {isQrTargetTypeRack(resolution) ? (
                  <Server className="size-5 shrink-0 text-cyan-ice" />
                ) : (
                  <Cpu className="size-5 shrink-0 text-emerald-400" />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded border border-cyan/30 bg-cyan/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-cyan-ice">
                      {isQrTargetTypeRack(resolution) ? 'RACK' : 'NODE'}
                    </span>
                    {isQrTargetTypeAsset(resolution) && (
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${ASSET_LIFECYCLE_COLOR[resolution.target.lifecycle_state]}`}
                      >
                        {resolution.target.lifecycle_state}
                      </span>
                    )}
                  </div>
                  <div className="title-display mt-1 text-base text-foreground truncate">
                    {resolution.target.name}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-border/30 pt-3 font-mono text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Target ID</span>
                <CopyableUserId value={resolution.target_id} />
              </div>

              {isQrTargetTypeRack(resolution) ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Capacity</span>
                    <span className="tabular-nums text-foreground">
                      {resolution.target.u_capacity}U
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Location</span>
                    <span className="tabular-nums text-foreground">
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
                        : 'Unplaced (in drawer)'}
                    </span>
                  </div>
                </>
              ) : isQrTargetTypeAsset(resolution) ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Placement</span>
                  <span className="tabular-nums text-foreground">
                    {resolution.target.current_placement
                      ? `U${resolution.target.current_placement.u_position} · ${
                          racksQuery.data?.data.find(
                            (r) =>
                              r.id ===
                              resolution.target.current_placement?.rack_id
                          )?.name ??
                          `Rack ${resolution.target.current_placement.rack_id}`
                        }`
                      : 'Unplaced (in drawer)'}
                  </span>
                </div>
              ) : null}
            </div>

            <div className="flex justify-end border-t border-border/30 pt-3">
              <button
                type="button"
                onClick={handleOpenInWorkspace}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan px-4 py-2 font-mono text-xs font-semibold text-slate-950 hover:brightness-110 transition"
              >
                Open in workspace
                <ArrowUpRight className="size-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalLayout>
  );
}
