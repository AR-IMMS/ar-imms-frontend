'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle, Lock } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import { useCreateMaintenanceActivityMutation } from '@/hooks/maintenance/use-maintenance-mutations';
import type { InvestigationChecklistDraftItem } from '@/types/incident';
import type { CreateMaintenanceStepInput } from '@/types/maintenance';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';
import { normalizeMaintenanceAssetIds } from '../../lib/maintenance-helpers';
import { MaintenanceChecklistBuilder } from './maintenance-checklist-builder';

const INPUT_CLS =
  'h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground';
const LABEL_CLS = 'block text-xs font-medium text-foreground';

const DEFAULT_STEPS: CreateMaintenanceStepInput[] = [
  {
    step_id: 'step-1',
    title: 'Verify target asset identity on site',
    runbook_ref: null,
  },
  {
    step_id: 'step-2',
    title: 'Inspect telemetry & apply runbook remediation',
    runbook_ref: null,
  },
];

export function CreateMaintenanceModal({
  defaultTicketId,
  defaultIncidentId,
  defaultAssetIds,
  initialChecklistDraft,
  onCreated,
  onClose,
}: {
  defaultTicketId?: number | null;
  defaultIncidentId?: string | null;
  defaultAssetIds?: string[];
  initialChecklistDraft?: InvestigationChecklistDraftItem[];
  onCreated?: (_activityId: string) => void;
  onClose: () => void;
}) {
  const [ticketId, setTicketId] = useState(
    defaultTicketId ? String(defaultTicketId) : ''
  );
  const [incidentId, setIncidentId] = useState(defaultIncidentId ?? '');
  const [title, setTitle] = useState(
    defaultIncidentId ? `Remediation for ${defaultIncidentId}` : ''
  );
  const [description, setDescription] = useState('');
  const [assetIdsInput, setAssetIdsInput] = useState(() =>
    normalizeMaintenanceAssetIds(defaultAssetIds ?? []).join(', ')
  );
  const [requiresAssetLock, setRequiresAssetLock] = useState(false);
  const [assignedTo, setAssignedTo] = useState('');
  const [steps, setSteps] = useState<CreateMaintenanceStepInput[]>(() =>
    initialChecklistDraft && initialChecklistDraft.length > 0
      ? initialChecklistDraft.map((item) => ({
          step_id: item.step_id,
          title: item.title,
          runbook_ref: item.runbook_ref ?? null,
        }))
      : DEFAULT_STEPS
  );
  const [error, setError] = useState<string | null>(null);
  const { getKeyFor, resetKey } = useIdempotentKey();
  const mutation = useCreateMaintenanceActivityMutation();

  const isFromAiDraft = Boolean(
    initialChecklistDraft && initialChecklistDraft.length > 0
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsedTicketId = Number(ticketId.trim());
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const trimmedAssignedTo = assignedTo.trim();
    const assetIds = normalizeMaintenanceAssetIds([assetIdsInput]);
    const cleanedSteps: CreateMaintenanceStepInput[] = steps
      .map((s) => {
        const trimmedStepId = s.step_id?.trim();
        const trimmedRunbook = s.runbook_ref?.trim();
        return {
          ...(trimmedStepId ? { step_id: trimmedStepId } : {}),
          title: s.title.trim(),
          ...(trimmedRunbook
            ? { runbook_ref: trimmedRunbook }
            : { runbook_ref: null }),
        };
      })
      .filter((s) => s.title.length > 0);

    if (!Number.isInteger(parsedTicketId) || parsedTicketId < 1) {
      setError('A valid positive Flow 04 ticket_id is required (BR-01).');
      return;
    }
    if (!trimmedTitle) {
      setError('Enter a maintenance activity title.');
      return;
    }
    if (requiresAssetLock && assetIds.length === 0) {
      setError('Provide at least one asset ID when Asset Lock is enabled.');
      return;
    }

    setError(null);
    const normalizedIncidentId = incidentId.trim() || null;
    const idempotencyKey = getKeyFor(
      `create-maint:${parsedTicketId}:${normalizedIncidentId ?? ''}:${trimmedTitle}:${assetIds.join('|')}:${requiresAssetLock}:${cleanedSteps.map((s) => s.step_id ?? s.title).join('|')}`
    );

    mutation.mutate(
      {
        payload: {
          ticket_id: parsedTicketId,
          incident_id: normalizedIncidentId,
          title: trimmedTitle,
          description: trimmedDescription || null,
          asset_ids: assetIds,
          requires_asset_lock: requiresAssetLock,
          assigned_to: trimmedAssignedTo || null,
          steps: cleanedSteps,
        },
        idempotencyKey,
      },
      {
        onSuccess: (created) => {
          resetKey();
          onCreated?.(created.activity_id);
          onClose();
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={onClose}
      isPending={mutation.isPending}
      maxWidth="max-w-2xl"
      title="Create Maintenance Activity"
    >
      <form
        onSubmit={handleSubmit}
        className="custom-scrollbar space-y-4 overflow-y-auto p-6"
      >
        {isFromAiDraft ? (
          <div className="flex items-start gap-2 rounded-md border border-amber/40 bg-amber/10 p-3 text-xs text-amber">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              Pre-populated from AI SRE advisory draft. Review, verify, and edit
              every step before creating (BR-04, BR-09).
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="maint-ticket-id" className={LABEL_CLS}>
              Flow 04 Ticket ID *
            </label>
            <input
              id="maint-ticket-id"
              type="number"
              min={1}
              value={ticketId}
              onChange={(e) => setTicketId(e.target.value)}
              placeholder="1042"
              className={`${INPUT_CLS} font-mono`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="maint-incident-id" className={LABEL_CLS}>
              Linked Incident ID (optional)
            </label>
            <input
              id="maint-incident-id"
              type="text"
              value={incidentId}
              onChange={(e) => setIncidentId(e.target.value)}
              placeholder="inc_01J..."
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="maint-title" className={LABEL_CLS}>
            Activity Title *
          </label>
          <input
            id="maint-title"
            type="text"
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Inspect edge-worker OOM condition on srv-win-01"
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="maint-description" className={LABEL_CLS}>
            Description (optional)
          </label>
          <textarea
            id="maint-description"
            rows={2}
            maxLength={4000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Scope, prerequisites, or rollback notes"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="maint-asset-ids" className={LABEL_CLS}>
              Affected Asset IDs {requiresAssetLock ? '*' : '(optional)'}
            </label>
            <input
              id="maint-asset-ids"
              type="text"
              value={assetIdsInput}
              onChange={(e) => setAssetIdsInput(e.target.value)}
              placeholder="srv-win-01, rack-a1"
              className={`${INPUT_CLS} font-mono`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="maint-assigned-to" className={LABEL_CLS}>
              Assigned To (optional)
            </label>
            <input
              id="maint-assigned-to"
              type="text"
              maxLength={128}
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              placeholder="Technician user ID or name"
              className={INPUT_CLS}
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border bg-surface-2/60 p-3 text-xs">
          <input
            type="checkbox"
            checked={requiresAssetLock}
            onChange={(e) => setRequiresAssetLock(e.target.checked)}
            className="mt-0.5 size-4 accent-primary"
          />
          <div className="space-y-0.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <Lock className="size-3.5 text-amber" aria-hidden="true" />
              <span>Require Asset Lock</span>
            </span>
            <p className="text-muted-foreground">
              Lock referenced assets into MAINTENANCE state when started
              (suppresses alerts until completed).
            </p>
          </div>
        </label>

        <MaintenanceChecklistBuilder steps={steps} onChange={setSteps} />

        {error ? (
          <p role="alert" className="text-xs text-critical">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-4 text-xs font-medium text-foreground hover:bg-surface-3 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {mutation.isPending ? 'Creating…' : 'Create Activity (PLANNED)'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
