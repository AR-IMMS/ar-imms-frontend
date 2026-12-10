'use client';

import { Rocket } from 'lucide-react';
import { FleetComingSoonShell } from '@/features/web-dashboard/fleet-management/components/shared/fleet-coming-soon-shell';
import { useFleetStore } from '@/features/web-dashboard/fleet-management/hooks/useFleetStore';

export default function FleetDeploymentsPage() {
  const selectedBulkAgentIds = useFleetStore((s) => s.selectedBulkAgentIds);
  const clearBulkAgentIds = useFleetStore((s) => s.clearBulkAgentIds);

  return (
    <FleetComingSoonShell
      title="Bulk Deployments"
      description="Bulk rollout wizard, compatibility pre-flight checks, and per-target rollback controls are scheduled for Phase 4."
      icon={Rocket}
      extraContent={
        selectedBulkAgentIds.length > 0 ? (
          <div className="space-y-2 rounded-md border border-primary/30 bg-primary/10 px-3 py-2.5 text-xs text-foreground">
            <div className="font-mono font-medium tabular-nums">
              {selectedBulkAgentIds.length}{' '}
              {selectedBulkAgentIds.length === 1 ? 'agent' : 'agents'} queued
              from Inventory
            </div>
            <button
              type="button"
              onClick={clearBulkAgentIds}
              className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Clear selection
            </button>
          </div>
        ) : undefined
      }
    />
  );
}
