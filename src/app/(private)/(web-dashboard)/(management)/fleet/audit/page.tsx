import { Suspense } from 'react';
import FleetAuditView from '@/features/web-dashboard/fleet-management/components/audit/fleet-audit-view';

export default function FleetAuditPage() {
  return (
    <Suspense fallback={null}>
      <FleetAuditView />
    </Suspense>
  );
}
