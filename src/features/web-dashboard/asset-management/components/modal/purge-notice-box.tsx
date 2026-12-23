'use client';

import { AlertTriangle, Trash2 } from 'lucide-react';
import type { PurgeActionPlan } from './purge-modal-copy';

export function PurgeNoticeBox({
  isChecking,
  plan,
  warningText,
}: {
  isChecking: boolean;
  plan: PurgeActionPlan;
  warningText: string;
}) {
  const isHardBlocked = plan.hardBlockers.length > 0;
  const hasAutoDetach = plan.autoDetachReasons.length > 0;
  const useAmber = hasAutoDetach && !isHardBlocked;

  return (
    <div
      className={`flex items-start gap-3 rounded-lg border p-4 ${
        useAmber
          ? 'border-amber/35 bg-amber/10'
          : 'border-critical/30 bg-critical/10'
      }`}
    >
      {isHardBlocked || hasAutoDetach ? (
        <AlertTriangle
          className={`mt-0.5 size-5 shrink-0 ${useAmber ? 'text-amber' : 'text-critical'}`}
          aria-hidden="true"
        />
      ) : (
        <Trash2
          className="mt-0.5 size-5 shrink-0 text-critical"
          aria-hidden="true"
        />
      )}
      <div className="space-y-1.5">
        <div
          className={`text-xs font-semibold uppercase tracking-wider ${useAmber ? 'text-amber' : 'text-critical'}`}
        >
          {isChecking
            ? 'Checking preconditions…'
            : isHardBlocked
              ? 'Cannot delete yet'
              : hasAutoDetach
                ? 'Preconditions will be cleared automatically'
                : 'Permanent action — cannot be undone'}
        </div>
        {isHardBlocked ? (
          <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-foreground/90">
            {plan.hardBlockers.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        ) : hasAutoDetach ? (
          <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-foreground/90">
            {plan.autoDetachReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs leading-relaxed text-foreground/85">
            {warningText}
          </p>
        )}
      </div>
    </div>
  );
}
