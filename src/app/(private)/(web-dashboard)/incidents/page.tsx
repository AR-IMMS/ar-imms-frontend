import { Suspense } from 'react';
import IncidentQueueView from '@/features/web-dashboard/incidents/components/queue/incident-queue-view';
import { IncidentTableSkeleton } from '@/features/web-dashboard/incidents/components/shared/incident-state-views';

export default function IncidentsPage() {
  return (
    <Suspense fallback={<IncidentTableSkeleton rows={6} />}>
      <IncidentQueueView />
    </Suspense>
  );
}
