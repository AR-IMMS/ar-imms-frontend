import { Suspense } from 'react';
import AssetGraphWorkspaceView from '@/features/web-dashboard/incidents/components/graph/asset-graph-workspace-view';
import { IncidentTableSkeleton } from '@/features/web-dashboard/incidents/components/shared/incident-state-views';

export default function AssetGraphPage() {
  return (
    <Suspense fallback={<IncidentTableSkeleton rows={5} />}>
      <AssetGraphWorkspaceView />
    </Suspense>
  );
}
