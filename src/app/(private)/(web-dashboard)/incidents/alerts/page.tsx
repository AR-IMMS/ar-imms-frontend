import { Suspense } from 'react';
import NormalizedAlertsView from '@/features/web-dashboard/incidents/components/alerts/normalized-alerts-view';
import { IncidentTableSkeleton } from '@/features/web-dashboard/incidents/components/shared/incident-state-views';

export default function NormalizedAlertsPage() {
  return (
    <Suspense fallback={<IncidentTableSkeleton rows={6} />}>
      <NormalizedAlertsView />
    </Suspense>
  );
}
