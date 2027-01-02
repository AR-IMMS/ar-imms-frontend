'use client';

import { Ban, Check } from 'lucide-react';
import type { IncidentStatus } from '@/types/incident';
import {
  INCIDENT_LIFECYCLE_STEPS,
  INCIDENT_STATUS_META,
} from '../../lib/incident-constants';

export function IncidentLifecycleStepper({
  status,
}: {
  status: IncidentStatus;
}) {
  if (status === 'DISMISSED') {
    return (
      <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface-1 px-4 py-2.5 text-xs">
        <Ban className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="font-semibold text-foreground">Dismissed</span>
        <span className="text-muted-foreground">
          {INCIDENT_STATUS_META.DISMISSED.description}
        </span>
      </div>
    );
  }

  const currentIndex = INCIDENT_LIFECYCLE_STEPS.indexOf(status);

  return (
    <ol
      aria-label="Incident lifecycle progression"
      className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-1 p-3 sm:grid-cols-4 lg:grid-cols-7"
    >
      {INCIDENT_LIFECYCLE_STEPS.map((step, index) => {
        const isDone = currentIndex > index || status === 'CLOSED';
        const isCurrent = currentIndex === index && status !== 'CLOSED';
        const meta = INCIDENT_STATUS_META[step];

        return (
          <li
            key={step}
            aria-current={isCurrent ? 'step' : undefined}
            className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-xs ${
              isCurrent
                ? 'border-primary/45 bg-primary/10 text-foreground'
                : isDone
                  ? 'border-neon-green/30 bg-neon-green/8 text-foreground'
                  : 'border-border bg-surface-2/50 text-muted-foreground'
            }`}
          >
            <span
              className={`grid size-5 shrink-0 place-items-center rounded-full border font-mono text-xs tabular-nums ${
                isCurrent
                  ? 'border-primary bg-primary text-primary-foreground font-semibold'
                  : isDone
                    ? 'border-neon-green bg-neon-green text-background font-semibold'
                    : 'border-border bg-surface-1 text-muted-foreground'
              }`}
            >
              {isDone ? (
                <Check className="size-3" aria-hidden="true" />
              ) : (
                index + 1
              )}
            </span>
            <span className="min-w-0 truncate font-medium">{meta.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
