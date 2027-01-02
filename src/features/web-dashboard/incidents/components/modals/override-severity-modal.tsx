'use client';

import { useState, type FormEvent } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import { useOverrideIncidentSeverityMutation } from '@/hooks/incidents/use-incident-mutations';
import {
  INCIDENT_SEVERITIES,
  type IncidentSeverity,
  type IncidentSummary,
} from '@/types/incident';
import { INCIDENT_SEVERITY_META } from '../../lib/incident-constants';
import { IncidentSeverityBadge } from '../shared/incident-badges';

export function OverrideIncidentSeverityModal({
  incident,
  onClose,
}: {
  incident: IncidentSummary;
  onClose: () => void;
}) {
  const [severity, setSeverity] = useState<IncidentSeverity>(incident.severity);
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const mutation = useOverrideIncidentSeverityMutation();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setValidationError(
        'An audit justification reason is required to override severity (F3-BR-06).'
      );
      return;
    }

    setValidationError(null);
    mutation.mutate(
      {
        incidentId: incident.incident_id,
        payload: { severity, reason: trimmedReason },
      },
      { onSuccess: onClose }
    );
  };

  return (
    <ModalLayout
      onClose={onClose}
      isPending={mutation.isPending}
      maxWidth="max-w-lg"
      title="Override Incident Severity"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div className="grid grid-cols-2 gap-3 rounded-md border border-border bg-surface-2 p-3.5 text-xs">
          <div className="space-y-1">
            <div className="text-muted-foreground">Derived Alert Severity</div>
            <IncidentSeverityBadge severity={incident.derived_severity} />
          </div>
          <div className="space-y-1">
            <div className="text-muted-foreground">Effective Severity</div>
            <IncidentSeverityBadge
              severity={incident.severity}
              derivedSeverity={incident.derived_severity}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="override-severity-select"
            className="block text-xs font-medium text-foreground"
          >
            New Effective Severity *
          </label>
          <select
            id="override-severity-select"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {INCIDENT_SEVERITIES.map((option) => (
              <option key={option} value={option}>
                {INCIDENT_SEVERITY_META[option].label} ({option})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="override-severity-reason"
            className="block text-xs font-medium text-foreground"
          >
            Audit justification *
          </label>
          <textarea
            id="override-severity-reason"
            rows={3}
            maxLength={1000}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Escalating to CRITICAL because shared PostgreSQL primary serves checkout path."
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {validationError ? (
            <p role="alert" className="text-xs text-critical">
              {validationError}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-4 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-amber px-4 text-xs font-semibold text-amber-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            {mutation.isPending ? 'Updating…' : 'Apply Severity Override'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
