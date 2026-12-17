'use client';

import { ArrowUpRight, Info } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import type { FleetPolicyDetail } from '@/types/fleet-rollout';
import { formatSelectorEntries } from '../../lib/fleet-policy-utils';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';

interface PolicyInspectorRuleSectionProps {
  policy: FleetPolicyDetail;
  onOpenRevision: (_revisionId: string) => void;
}

export function PolicyInspectorRuleSection({
  policy,
  onOpenRevision,
}: PolicyInspectorRuleSectionProps) {
  return (
    <DetailSection
      title="Policy Rule"
      icon={<Info className="size-3.5 text-primary" strokeWidth={1.8} />}
    >
      <dl className="divide-y divide-border text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Desired Revision</dt>
          <dd className="flex items-center gap-1.5">
            <CopyableUserId value={policy.desired_revision_id} />
            <button
              type="button"
              onClick={() => onOpenRevision(policy.desired_revision_id)}
              title="Open revision in Configuration Library"
              aria-label="Open revision in Configuration Library"
              className="inline-flex size-6 cursor-pointer items-center justify-center rounded border border-border bg-surface-2 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </button>
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Priority</dt>
          <dd className="font-mono tabular-nums text-foreground">
            P{policy.priority ?? 0}
          </dd>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Selector</dt>
          <dd className="flex flex-wrap justify-end gap-1">
            {policy.selector_cel ? (
              <span className="rounded border border-primary/40 bg-primary/10 px-1.5 py-0.5 font-mono text-primary">
                CEL: {policy.selector_cel}
              </span>
            ) : null}
            {formatSelectorEntries(policy.selector).map((pair) => (
              <span
                key={pair.key}
                className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-foreground"
              >
                {pair.key}={pair.value}
              </span>
            ))}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Created By</dt>
          <dd>
            <FleetActorIdentity actorId={policy.created_by} />
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Updated At</dt>
          <dd className="font-mono tabular-nums text-foreground">
            {formatFleetTimestamp(policy.updated_at)}
          </dd>
        </div>
      </dl>
    </DetailSection>
  );
}
