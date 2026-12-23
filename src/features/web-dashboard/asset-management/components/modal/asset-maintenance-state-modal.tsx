'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRight, LoaderCircle, Lock, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import CopyableUserId from '@/components/common/copyable-user-id';
import ModalLayout from '@/components/layout/modal-layout';
import { useUpdateAssetMaintenanceStateMutation } from '@/hooks/asset/use-asset-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { AssetApiReference } from '@/types/assets';
import { ASSET_LIFECYCLE_COLOR } from '../../lib/constant';
import {
  buildMaintenanceStatePayload,
  getNextMaintenanceTargetState,
  MAINTENANCE_REASON_MAX_LENGTH,
  MAINTENANCE_TICKET_ID_MAX_LENGTH,
} from '../../lib/utils/maintenance-state';

interface AssetMaintenanceStateModalProps {
  asset: Pick<AssetApiReference, 'id' | 'name' | 'lifecycle_state'>;
  onClose: () => void;
}

export default function AssetMaintenanceStateModal({
  asset,
  onClose,
}: AssetMaintenanceStateModalProps) {
  const [reason, setReason] = useState('');
  const [ticketId, setTicketId] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const mutation = useUpdateAssetMaintenanceStateMutation();

  const targetState = getNextMaintenanceTargetState(asset.lifecycle_state);
  const isUnlocking = targetState === 'ACTIVE';

  const handleClose = () => {
    if (mutation.isPending) return;
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;

    const result = buildMaintenanceStatePayload({
      currentState: asset.lifecycle_state,
      reason,
      ticketId,
    });
    if (!result.payload) {
      setValidationError(result.error);
      return;
    }

    setValidationError(null);
    mutation.mutate(
      { assetId: asset.id, payload: result.payload },
      {
        onSuccess: (res) => {
          toast.success(
            `Node "${res.name}" transitioned to ${res.lifecycle_state}.`
          );
          onClose();
        },
      }
    );
  };

  const apiErrorMessage = mutation.error
    ? isApiError(mutation.error)
      ? (mutation.error.detail ?? mutation.error.message)
      : 'Could not update maintenance state.'
    : null;
  const displayError = validationError ?? apiErrorMessage;

  return (
    <ModalLayout
      onClose={handleClose}
      title={isUnlocking ? 'Unlock Maintenance' : 'Enter Maintenance'}
      isPending={mutation.isPending}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div className="space-y-2.5 rounded-lg border border-border bg-surface-1 px-4 py-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Node</span>
            <span className="truncate font-semibold text-foreground">
              {asset.name}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">ID</span>
            <CopyableUserId value={asset.id} />
          </div>
          {targetState && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Transition</span>
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold">
                <span
                  className={`rounded border px-1.5 py-0.5 text-xs ${ASSET_LIFECYCLE_COLOR[asset.lifecycle_state]}`}
                >
                  {asset.lifecycle_state}
                </span>
                <ArrowRight
                  className="size-3 text-muted-foreground"
                  aria-hidden="true"
                />
                <span
                  className={`rounded border px-1.5 py-0.5 text-xs ${ASSET_LIFECYCLE_COLOR[targetState]}`}
                >
                  {targetState}
                </span>
              </span>
            </div>
          )}
        </div>

        <div
          className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
            isUnlocking
              ? 'border-neon-green/30 bg-neon-green/10'
              : 'border-amber/30 bg-amber/10'
          }`}
        >
          {isUnlocking ? (
            <Unlock
              className="mt-0.5 size-4 shrink-0 text-neon-green"
              aria-hidden="true"
            />
          ) : (
            <Lock
              className="mt-0.5 size-4 shrink-0 text-amber"
              aria-hidden="true"
            />
          )}
          <p className="leading-relaxed text-foreground/90">
            {isUnlocking
              ? 'Restores this node to ACTIVE (for example after an aborted or manual maintenance lock) and resumes alert evaluation. The reason is recorded in the audit log.'
              : 'Locks this node in MAINTENANCE so alerts are suppressed until it is unlocked or maintenance completes. The reason is recorded in the audit log.'}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="maintenance-state-reason"
              className="text-xs font-medium text-foreground"
            >
              Reason <span className="text-critical">*</span>
            </label>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {reason.length}/{MAINTENANCE_REASON_MAX_LENGTH}
            </span>
          </div>
          <textarea
            id="maintenance-state-reason"
            name="reason"
            rows={3}
            required
            maxLength={MAINTENANCE_REASON_MAX_LENGTH}
            disabled={mutation.isPending}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder={
              isUnlocking
                ? 'Describe why maintenance lock is being cleared'
                : 'Describe the maintenance work or reason for alert suppression'
            }
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="maintenance-state-ticket-id"
            className="text-xs font-medium text-foreground"
          >
            Ticket ID{' '}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </label>
          <input
            id="maintenance-state-ticket-id"
            name="ticket_id"
            type="text"
            maxLength={MAINTENANCE_TICKET_ID_MAX_LENGTH}
            disabled={mutation.isPending}
            value={ticketId}
            onChange={(event) => {
              setTicketId(event.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Optional reference (e.g. TK-1042)"
            className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          />
        </div>

        {displayError && (
          <div
            role="alert"
            className="rounded-lg border border-critical/40 bg-critical/10 px-3.5 py-2.5 text-xs leading-relaxed text-critical"
          >
            {displayError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={handleClose}
            className="min-h-9 cursor-pointer rounded-lg border border-border px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending || !targetState}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
              isUnlocking
                ? 'bg-primary text-primary-foreground hover:brightness-110'
                : 'bg-amber text-amber-foreground hover:brightness-110'
            }`}
          >
            {mutation.isPending && (
              <LoaderCircle
                className="size-3.5 animate-spin"
                aria-hidden="true"
              />
            )}
            {mutation.isPending
              ? 'Updating…'
              : isUnlocking
                ? 'Confirm Unlock'
                : 'Confirm Maintenance Lock'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
