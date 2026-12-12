'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import { useCreateMaintenanceActivityMutation } from '@/hooks/maintenance/use-maintenance-mutations';
import type { InvestigationChecklistDraftItem } from '@/types/incident';
import type { CreateMaintenanceChecklistItemInput } from '@/types/maintenance';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';
import { MaintenanceChecklistBuilder } from './maintenance-checklist-builder';

const DEFAULT_STEPS: CreateMaintenanceChecklistItemInput[] = [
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
  const [runbookRef, setRunbookRef] = useState(
    initialChecklistDraft?.find((d) => d.runbook_ref)?.runbook_ref ?? ''
  );
  const [assetIdsInput, setAssetIdsInput] = useState(
    defaultAssetIds?.join(', ') ?? ''
  );
  const [steps, setSteps] = useState<CreateMaintenanceChecklistItemInput[]>(() =>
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
    const assetIds = Array.from(
      new Set(
        assetIdsInput
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );
    const cleanedSteps = steps
      .map((s) => ({
        step_id: s.step_id.trim(),
        title: s.title.trim(),
        runbook_ref: s.runbook_ref?.trim() || null,
      }))
      .filter((s) => s.step_id && s.title);

    if (!Number.isInteger(parsedTicketId) || parsedTicketId < 1) {
      setError('A valid positive Flow 04 ticket_id is required (BR-01).');
      return;
    }
    if (!trimmedTitle) {
      setError('Enter a maintenance activity title.');
      return;
    }
    if (assetIds.length === 0) {
      setError('Provide at least one target asset ID or asset_ref.');
      return;
    }
    if (cleanedSteps.length === 0) {
      setError('Include at least one reviewed checklist step.');
      return;
    }

    setError(null);
    const normalizedIncidentId = incidentId.trim() || null;
    const normalizedRunbook = runbookRef.trim() || null;
    const idempotencyKey = getKeyFor(
      `create-maint:${parsedTicketId}:${normalizedIncidentId ?? ''}:${trimmedTitle}:${assetIds.join('|')}:${cleanedSteps.map((s) => s.step_id).join('|')}`
    );

    mutation.mutate(
      {
        payload: {
          ticket_id: parsedTicketId,
          incident_id: normalizedIncidentId,
          title: trimmedTitle,
          runbook_ref: normalizedRunbook,
          asset_ids: assetIds,
          checklist: cleanedSteps,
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
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Pre-populated from AI SRE advisory draft. Review, verify, and edit
              every step before creating (BR-04, BR-09).
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="maint-ticket-id"
              className="block text-xs font-medium text-foreground"
            >
              Flow 04 Ticket ID *
            </label>
            <input
              id="maint-ticket-id"
              type="number"
              min={1}
              value={ticketId}
              onChange={(e) => setTicketId(e.target.value)}
              placeholder="1042"
              className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="maint-incident-id"
              className="block text-xs font-medium text-foreground"
            >
              Linked Incident ID (optional)
            </label>
            <input
              id="maint-incident-id"
              type="text"
              value={incidentId}
              onChange={(e) => setIncidentId(e.target.value)}
              placeholder="inc_01J..."
              className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="maint-title"
            className="block text-xs font-medium text-foreground"
          >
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="maint-asset-ids"
              className="block text-xs font-medium text-foreground"
            >
              Affected Asset IDs *
            </label>
            <input
              id="maint-asset-ids"
              type="text"
              value={assetIdsInput}
              onChange={(e) => setAssetIdsInput(e.target.value)}
              placeholder="asset:srv-win-01, rack:rack-a1"
              className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="maint-runbook"
              className="block text-xs font-medium text-foreground"
            >
              Runbook Reference (optional)
            </label>
            <input
              id="maint-runbook"
              type="text"
              value={runbookRef}
              onChange={(e) => setRunbookRef(e.target.value)}
              placeholder="runbooks/oom-recovery.md"
              className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground"
            />
          </div>
        </div>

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
