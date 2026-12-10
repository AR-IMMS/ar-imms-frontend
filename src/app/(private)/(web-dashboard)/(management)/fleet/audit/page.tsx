'use client';

import { ScrollText } from 'lucide-react';
import { FleetComingSoonShell } from '@/features/web-dashboard/fleet-management/components/shared/fleet-coming-soon-shell';

export default function FleetAuditPage() {
  return (
    <FleetComingSoonShell
      title="Fleet Audit Log"
      description="Filterable Fleet audit trail and redacted payload inspection drawer are scheduled for Phase 5."
      icon={ScrollText}
    />
  );
}
