'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import { useUpdateRackApiMutation } from '@/hooks/asset/use-asset-mutations';
import { useRackQuery } from '@/hooks/asset/use-asset-queries';
import type { AssetApiUpdateRackRequest } from '@/types/assets';
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  ASSET_NAME_MAX_LENGTH,
  RACK_U_CAPACITY_PRESETS,
} from '../../lib/constant';

const INPUT_CLASS =
  'h-9 w-full rounded-md border border-border bg-surface-1 px-3 text-xs text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60';
const LABEL_CLASS = 'block text-xs font-medium text-foreground';

export function EditRackLoader({ rackId }: { rackId: string }) {
  const setCreateEditRackModal = useAssetStore((s) => s.setCreateEditRackModal);
  const rackQuery = useRackQuery(rackId);
  const rack = rackQuery.data?.data;

  if (!rack) {
    return (
      <ModalLayout
        onClose={() => setCreateEditRackModal(null)}
        eyebrow="ADMIN // EDIT RACK"
        title="Edit rack"
        maxWidth="max-w-md"
      >
        <div className="space-y-3 p-6" aria-busy="true">
          <div className="h-9 animate-pulse rounded-md bg-surface-2" />
          <div className="h-9 animate-pulse rounded-md bg-surface-2" />
          {rackQuery.isError && (
            <p className="text-xs text-critical">Could not load rack.</p>
          )}
        </div>
      </ModalLayout>
    );
  }

  return (
    <EditRackForm
      rackId={rack.id}
      initialName={rack.name}
      initialCapacity={rack.u_capacity}
    />
  );
}

function EditRackForm({
  rackId,
  initialName,
  initialCapacity,
}: {
  rackId: string;
  initialName: string;
  initialCapacity: number;
}) {
  const setCreateEditRackModal = useAssetStore((s) => s.setCreateEditRackModal);
  const updateRack = useUpdateRackApiMutation();
  const isPending = updateRack.isPending;

  const [name, setName] = useState(initialName);
  const [uCapacity, setUCapacity] = useState(String(initialCapacity));

  const trimmed = name.trim();
  const parsedCapacity = Number(uCapacity);
  const validCapacity =
    uCapacity.trim() !== '' &&
    Number.isInteger(parsedCapacity) &&
    parsedCapacity >= 1;

  let error: string | null = null;
  if (!trimmed) error = 'Rack name is required.';
  else if (trimmed.length > ASSET_NAME_MAX_LENGTH)
    error = `Rack name must be ${ASSET_NAME_MAX_LENGTH} characters or fewer.`;
  else if (!validCapacity) error = 'U capacity must be a whole number >= 1.';

  const handleClose = () => {
    if (isPending) return;
    setCreateEditRackModal(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (error || isPending) return;

    const payload: AssetApiUpdateRackRequest = {};
    if (trimmed !== initialName) payload.name = trimmed;
    if (parsedCapacity !== initialCapacity) payload.u_capacity = parsedCapacity;

    if (Object.keys(payload).length === 0) {
      setCreateEditRackModal(null);
      return;
    }

    updateRack.mutate(
      { rackId, payload },
      {
        onSuccess: (res) => {
          toast.success(`Rack "${res.data.name}" updated.`);
          setCreateEditRackModal(null);
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow="ADMIN // EDIT RACK"
      title={`Edit ${initialName}`}
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div className="space-y-1.5">
          <label htmlFor="edit-rack-name" className={LABEL_CLASS}>
            Rack name
          </label>
          <input
            id="edit-rack-name"
            name="rackName"
            type="text"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            disabled={isPending}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="edit-rack-capacity" className={LABEL_CLASS}>
            Capacity (U)
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="edit-rack-capacity"
              name="rackCapacity"
              type="number"
              inputMode="numeric"
              min={1}
              disabled={isPending}
              value={uCapacity}
              onChange={(e) => setUCapacity(e.target.value)}
              className={`${INPUT_CLASS} font-mono tabular-nums`}
            />
            {RACK_U_CAPACITY_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={isPending}
                onClick={() => setUCapacity(String(preset))}
                className={`h-9 shrink-0 cursor-pointer rounded-md border px-2.5 font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                  parsedCapacity === preset
                    ? 'border-primary bg-primary/10 font-semibold text-primary'
                    : 'border-border bg-surface-1 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                }`}
              >
                {preset}U
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-xs text-critical" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center justify-center gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={handleClose}
            className="h-9 cursor-pointer rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending || !!error}
            className="h-9 cursor-pointer rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            {isPending ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
