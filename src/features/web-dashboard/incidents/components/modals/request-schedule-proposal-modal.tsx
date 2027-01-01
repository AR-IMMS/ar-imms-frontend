'use client';

import { useState, type FormEvent } from 'react';
import { CalendarClock, Loader2 } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useRequestScheduleProposalMutation,
  useScheduleProposalQuery,
} from '@/hooks/scheduling/use-scheduling-radar';
import type { ProposalUrgency } from '@/types/scheduling';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';

function toUtc7InputValue(date: Date): string {
  const shifted = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 16);
}

function utc7InputToIsoUtc(localValue: string): string {
  // Interpret YYYY-MM-DDTHH:mm strictly in DC timezone Asia/Ho_Chi_Minh (UTC+7).
  return new Date(`${localValue}:00+07:00`).toISOString();
}

function formatSlotUtc7(isoUtc: string): string {
  const d = new Date(isoUtc);
  if (Number.isNaN(d.getTime())) return isoUtc;
  return `${new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d)} UTC+7`;
}

export function RequestScheduleProposalModal({
  incidentId,
  initialAssetRefs,
  onClose,
}: {
  incidentId?: string | null;
  initialAssetRefs: string[];
  onClose: () => void;
}) {
  const now = new Date();
  const [assetsInput, setAssetsInput] = useState(initialAssetRefs.join(', '));
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [urgency, setUrgency] = useState<ProposalUrgency>('URGENT');
  const [searchFrom, setSearchFrom] = useState(() => toUtc7InputValue(now));
  const [searchTo, setSearchTo] = useState(() =>
    toUtc7InputValue(new Date(now.getTime() + 24 * 60 * 60 * 1000))
  );
  const [error, setError] = useState<string | null>(null);
  const [proposalId, setProposalId] = useState<string | null>(null);

  const { getKeyFor, resetKey } = useIdempotentKey();
  const mutation = useRequestScheduleProposalMutation();
  const proposalQuery = useScheduleProposalQuery(
    proposalId,
    Boolean(proposalId)
  );
  const proposal = proposalQuery.data ?? null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const assetRefs = Array.from(
      new Set(
        assetsInput
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean)
      )
    );
    if (assetRefs.length === 0) {
      setError('At least one target_asset_ref is required.');
      return;
    }
    const fromIso = utc7InputToIsoUtc(searchFrom);
    const toIso = utc7InputToIsoUtc(searchTo);
    if (Date.parse(toIso) <= Date.parse(fromIso)) {
      setError('Search end time must be after start time.');
      return;
    }

    setError(null);
    const key = getKeyFor(
      `proposal:${incidentId ?? ''}:${assetRefs.join('|')}:${durationMinutes}:${urgency}:${fromIso}:${toIso}`
    );
    mutation.mutate(
      {
        payload: {
          target_asset_refs: assetRefs,
          duration_minutes: durationMinutes,
          search_from_utc: fromIso,
          search_to_utc: toIso,
          urgency,
          ...(incidentId ? { incident_id: incidentId } : {}),
        },
        idempotencyKey: key,
      },
      {
        onSuccess: (created) => {
          resetKey();
          setProposalId(created.proposal_id);
        },
      }
    );
  };

  return (
    <ModalLayout
      title="Request AI Schedule Proposal"
      isPending={mutation.isPending}
      onClose={onClose}
      maxWidth="max-w-lg"
    >
      <p className="mb-3 text-xs text-muted-foreground">
        Human-reviewed request (BR-09). Scheduling Agent proposes candidate
        maintenance windows only — no window is created without approval.
      </p>
      {proposalId ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-md border border-border bg-surface-2 px-3 py-2 text-xs">
            {proposal?.status === 'GENERATING' || !proposal ? (
              <Loader2
                className="size-4 animate-spin text-primary"
                aria-hidden="true"
              />
            ) : (
              <CalendarClock
                className="size-4 text-neon-green"
                aria-hidden="true"
              />
            )}
            <span className="font-mono text-foreground">{proposalId}</span>
            <span className="ml-auto rounded border border-border bg-surface-1 px-2 py-0.5 font-mono text-[11px] text-primary">
              {proposal?.status ?? 'GENERATING'}
            </span>
          </div>

          {proposal?.rationale ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {proposal.rationale}
            </p>
          ) : null}
          {proposal?.abstain_reason ? (
            <p className="rounded-md border border-amber/40 bg-amber/10 px-3 py-2 text-xs text-amber">
              {proposal.abstain_reason}
            </p>
          ) : null}

          {proposal && proposal.candidate_slots.length > 0 ? (
            <ul className="space-y-2">
              {proposal.candidate_slots.map((slot) => (
                <li
                  key={slot.slot_index}
                  className="rounded-md border border-border bg-surface-2/60 px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-foreground">
                    <span>
                      {formatSlotUtc7(slot.starts_at_utc)} →{' '}
                      {formatSlotUtc7(slot.ends_at_utc)}
                    </span>
                    <span className="text-neon-green">
                      Score {Math.round(slot.score * 100)}%
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                    Blast radius: {slot.blast_radius_count} asset(s)
                  </p>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Close
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label
              htmlFor="proposal-assets"
              className="block text-xs font-medium text-foreground"
            >
              Target Asset Refs
            </label>
            <input
              id="proposal-assets"
              type="text"
              required
              value={assetsInput}
              onChange={(e) => setAssetsInput(e.target.value)}
              placeholder="asset:node-01, asset:db-01"
              className="h-9 w-full rounded-md border border-input bg-surface-1 px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="proposal-duration"
                className="block text-xs font-medium text-foreground"
              >
                Duration (minutes)
              </label>
              <input
                id="proposal-duration"
                type="number"
                min={5}
                max={1440}
                required
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(Number.parseInt(e.target.value, 10) || 60)
                }
                className="h-9 w-full rounded-md border border-input bg-surface-1 px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="proposal-urgency"
                className="block text-xs font-medium text-foreground"
              >
                Urgency
              </label>
              <select
                id="proposal-urgency"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as ProposalUrgency)}
                className="h-9 w-full rounded-md border border-input bg-surface-1 px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="URGENT">Urgent</option>
                <option value="ROUTINE">Routine</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="proposal-from"
                className="block text-xs font-medium text-foreground"
              >
                Search From (UTC+7)
              </label>
              <input
                id="proposal-from"
                type="datetime-local"
                required
                value={searchFrom}
                onChange={(e) => setSearchFrom(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="proposal-to"
                className="block text-xs font-medium text-foreground"
              >
                Search To (UTC+7)
              </label>
              <input
                id="proposal-to"
                type="datetime-local"
                required
                value={searchTo}
                onChange={(e) => setSearchTo(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          {error ? (
            <p role="alert" className="text-xs text-critical">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              {mutation.isPending ? 'Requesting…' : 'Request Proposal'}
            </button>
          </div>
        </form>
      )}
    </ModalLayout>
  );
}
