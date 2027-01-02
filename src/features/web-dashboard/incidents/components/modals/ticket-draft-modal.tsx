'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import ModalLayout from '@/components/layout/modal-layout';
import { usePrepareTicketDraftMutation } from '@/hooks/incidents/use-incident-mutations';
import type { IncidentDetail, IncidentTicketDraft } from '@/types/incident';
import { INCIDENT_DRAFT_STORAGE_KEY } from '../../lib/incident-constants';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';

function buildInitialDescription(detail: IncidentDetail): string {
  const latestReport = detail.investigations.at(-1);
  const topHyp = latestReport?.hypotheses[0];
  const lines = [
    `Incident ID: ${detail.incident_id}`,
    `Severity: ${detail.severity} (Derived: ${detail.derived_severity})`,
    `Root Asset Ref: ${detail.root_asset_ref ?? 'Unassigned'}`,
  ];
  if (topHyp) {
    lines.push(
      `AI SRE Hypothesis (${Math.round(topHyp.confidence * 100)}%): ${topHyp.summary}`
    );
  }
  return lines.join('\n');
}

export function PrepareTicketDraftModal({
  detail,
  canCreateTickets,
  onDraftPrepared,
  onClose,
}: {
  detail: IncidentDetail;
  canCreateTickets: boolean;
  onDraftPrepared: (_draft: IncidentTicketDraft) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(detail.title.slice(0, 200));
  const [description, setDescription] = useState(() =>
    buildInitialDescription(detail)
  );
  const [assetIdsInput, setAssetIdsInput] = useState(
    detail.asset_refs.join(', ')
  );
  const [preparedDraft, setPreparedDraft] =
    useState<IncidentTicketDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { getKeyFor, resetKey } = useIdempotentKey();
  const mutation = usePrepareTicketDraftMutation();

  const parsedAssetIds = useMemo(
    () =>
      Array.from(
        new Set(
          assetIdsInput
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean)
        )
      ),
    [assetIdsInput]
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    if (!trimmedTitle || !trimmedDesc) {
      setError('Both draft title and description are required.');
      return;
    }

    setError(null);
    const idempotencyKey = getKeyFor(
      `draft:${detail.incident_id}:${trimmedTitle}:${trimmedDesc}:${parsedAssetIds.join('|')}`
    );

    mutation.mutate(
      {
        incidentId: detail.incident_id,
        payload: {
          title: trimmedTitle,
          description: trimmedDesc,
          ...(parsedAssetIds.length > 0 ? { asset_ids: parsedAssetIds } : {}),
        },
        idempotencyKey,
      },
      {
        onSuccess: (draft) => {
          resetKey();
          setPreparedDraft(draft);
          onDraftPrepared(draft);
        },
      }
    );
  };

  const handlePromote = () => {
    if (!preparedDraft || typeof window === 'undefined') return;
    window.sessionStorage.setItem(
      INCIDENT_DRAFT_STORAGE_KEY,
      JSON.stringify(preparedDraft)
    );
    router.push(
      `/tickets?incidentId=${encodeURIComponent(detail.incident_id)}&draftId=${encodeURIComponent(preparedDraft.draft_id)}`
    );
    onClose();
  };

  return (
    <ModalLayout
      onClose={onClose}
      isPending={mutation.isPending}
      maxWidth="max-w-xl"
      title="Prepare Flow 04 Ticket Draft"
    >
      {preparedDraft ? (
        <div className="space-y-4 p-6 text-xs">
          <div className="space-y-2 rounded-md border border-neon-green/35 bg-neon-green/10 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground">
                Reviewed Draft Created
              </span>
              <span className="font-mono text-muted-foreground">
                revision: {preparedDraft.revision}
              </span>
            </div>
            <CopyableUserId value={preparedDraft.draft_id} size="xs" />
            <p className="text-foreground">{preparedDraft.title}</p>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-4 text-xs font-medium text-foreground hover:bg-surface-3"
            >
              Keep in War Room
            </button>
            {canCreateTickets ? (
              <button
                type="button"
                onClick={handlePromote}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                <span>Promote to Flow 04 Ticket</span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="space-y-1.5">
            <label
              htmlFor="draft-title"
              className="block text-xs font-medium text-foreground"
            >
              Draft Ticket Title *
            </label>
            <input
              id="draft-title"
              type="text"
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="draft-description"
              className="block text-xs font-medium text-foreground"
            >
              Operational Context & Evidence Summary *
            </label>
            <textarea
              id="draft-description"
              rows={5}
              maxLength={8000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="draft-asset-ids"
              className="block text-xs font-medium text-foreground"
            >
              Asset IDs (comma-separated, optional)
            </label>
            <input
              id="draft-asset-ids"
              type="text"
              value={assetIdsInput}
              onChange={(e) => setAssetIdsInput(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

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
              {mutation.isPending ? 'Creating Draft…' : 'Create Ticket Draft'}
            </button>
          </div>
        </form>
      )}
    </ModalLayout>
  );
}
