'use client';

import { useState } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import { useUpdateFleetConfigurationMutation } from '@/hooks/fleet/use-fleet-config-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetConfigurationDetail } from '@/types/fleet-config';
import { FleetOsBadge } from '../shared/fleet-status-badge';

interface ConfigEditMetadataModalProps {
  config: FleetConfigurationDetail;
  onClose: () => void;
}

export function ConfigEditMetadataModal({
  config,
  onClose,
}: ConfigEditMetadataModalProps) {
  const [name, setName] = useState(config.name);
  const [description, setDescription] = useState(config.description ?? '');
  const updateMutation = useUpdateFleetConfigurationMutation();

  const trimmedName = name.trim();
  const trimmedDesc = description.trim();
  const isDirty =
    trimmedName !== config.name || trimmedDesc !== (config.description ?? '');
  const isValid =
    trimmedName.length >= 1 &&
    trimmedName.length <= 128 &&
    trimmedDesc.length <= 256;

  const errorMessage = updateMutation.isError
    ? isApiError(updateMutation.error)
      ? updateMutation.error.code === 'CONFIGURATION_NAME_ALREADY_EXISTS' ||
        updateMutation.error.status === 409
        ? 'A configuration with this name already exists (case-insensitive).'
        : updateMutation.error.message
      : 'Failed to update configuration metadata.'
    : null;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!isValid || !isDirty || updateMutation.isPending) {
      return;
    }
    updateMutation.mutate(
      {
        configId: config.config_id,
        payload: {
          ...(trimmedName !== config.name ? { name: trimmedName } : {}),
          ...(trimmedDesc !== (config.description ?? '')
            ? { description: trimmedDesc || null }
            : {}),
        },
      },
      {
        onSuccess: () => onClose(),
      }
    );
  }

  return (
    <ModalLayout
      title="Edit Configuration Metadata"
      maxWidth="max-w-lg"
      isPending={updateMutation.isPending}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6 text-xs">
        <div className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2">
          <span className="text-muted-foreground">
            Target Platform (immutable)
          </span>
          <FleetOsBadge os={config.platform} />
        </div>

        <label className="block space-y-1.5">
          <span className="font-medium text-foreground">
            Configuration Name <span className="text-critical">*</span>
          </span>
          <input
            type="text"
            required
            maxLength={128}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (updateMutation.isError) updateMutation.reset();
            }}
            placeholder="e.g. linux-prod-base"
            className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="font-medium text-foreground">Description</span>
          <textarea
            rows={3}
            maxLength={256}
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              if (updateMutation.isError) updateMutation.reset();
            }}
            placeholder="Describe what telemetry this configuration collects (optional)"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <span className="block text-right font-mono text-[11px] tabular-nums text-muted-foreground">
            {trimmedDesc.length}/256
          </span>
        </label>

        {errorMessage ? (
          <p
            role="alert"
            className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
          >
            {errorMessage}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={updateMutation.isPending}
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground hover:bg-surface-2 hover:text-foreground disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isValid || !isDirty || updateMutation.isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {updateMutation.isPending ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
