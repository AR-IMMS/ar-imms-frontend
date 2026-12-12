import { Suspense } from 'react';
import MaintenanceWorkspaceView from '@/features/web-dashboard/incidents/components/maintenance/maintenance-workspace-view';
import { IncidentTableSkeleton } from '@/features/web-dashboard/incidents/components/shared/incident-state-views';

export default function MaintenancePage() {
  return (
    <Suspense fallback={<IncidentTableSkeleton rows={6} />}>
      <MaintenanceWorkspaceView />
    </Suspense>
  );
}
