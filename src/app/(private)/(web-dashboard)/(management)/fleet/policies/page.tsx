'use client';

import { ShieldCheck } from 'lucide-react';
import { FleetComingSoonShell } from '@/features/web-dashboard/fleet-management/components/shared/fleet-coming-soon-shell';

export default function FleetPoliciesPage() {
  return (
    <FleetComingSoonShell
      title="Fleet Policies"
      description="Exact-match policy rules, conflict detection banners, and manual override release tools are scheduled for Phase 5."
      icon={ShieldCheck}
    />
  );
}
