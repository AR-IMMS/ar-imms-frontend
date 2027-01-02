'use client';

import { ClipboardList, Wrench } from 'lucide-react';
import { DetailSection } from '@/components/common/detail-section';
import type { InvestigationChecklistDraftItem } from '@/types/incident';
import { ChecklistRiskBadge } from '../shared/incident-badges';

export function AiChecklistDraftCard({
  items,
  hasTicket,
  canManageMaintenance,
  maintenanceUnavailable = false,
  onCreateFromDraft,
}: {
  items: InvestigationChecklistDraftItem[];
  hasTicket: boolean;
  canManageMaintenance: boolean;
  maintenanceUnavailable?: boolean;
  onCreateFromDraft?: (_items: InvestigationChecklistDraftItem[]) => void;
}) {
  return (
    <DetailSection
      title="Advisory Checklist Draft (Human Review Required)"
      icon={<ClipboardList className="size-3.5 text-primary" />}
      count={items.length}
      rightSlot={
        canManageMaintenance && items.length > 0 && onCreateFromDraft ? (
          <button
            type="button"
            disabled={!hasTicket || maintenanceUnavailable}
            onClick={() => onCreateFromDraft(items)}
            title={
              maintenanceUnavailable
                ? 'Maintenance Activities API pending backend (ISSUE-B3-05)'
                : hasTicket
                  ? 'Review & customize AI steps into a Maintenance Activity (BR-04)'
                  : 'Link or promote a Flow 04 Ticket before creating Maintenance (BR-01)'
            }
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded border border-primary/40 bg-primary/10 px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Wrench className="size-3" aria-hidden="true" />
            <span>Review & Create Maintenance</span>
          </button>
        ) : null
      }
    >
      {items.length === 0 ? (
        <p className="p-4 text-xs text-muted-foreground">
          No remediation steps drafted in this investigation.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {!hasTicket && canManageMaintenance ? (
            <div className="bg-surface-2/60 px-4 py-2 text-xs text-muted-foreground">
              Prepare & create a Flow 04 Ticket first before converting this
              draft into a Maintenance Activity (BR-01).
            </div>
          ) : null}

          {items.map((item, idx) => (
            <div
              key={item.step_id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {idx + 1}. {item.step_id}
                  </span>
                  <span className="font-medium text-foreground">
                    {item.title}
                  </span>
                </div>
                {item.runbook_ref ? (
                  <div className="font-mono text-muted-foreground">
                    Runbook: {item.runbook_ref}
                  </div>
                ) : null}
              </div>
              <ChecklistRiskBadge risk={item.risk} />
            </div>
          ))}
        </div>
      )}
    </DetailSection>
  );
}
