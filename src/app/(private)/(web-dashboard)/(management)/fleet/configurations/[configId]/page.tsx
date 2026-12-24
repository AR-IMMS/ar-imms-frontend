'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ConfigDetailView } from '@/features/web-dashboard/fleet-management/components/configurations/config-detail-view';
import { FleetTableSkeleton } from '@/features/web-dashboard/fleet-management/components/shared/fleet-state-views';

function ConfigDetailPageContent() {
  const params = useParams<{ configId: string }>();
  const searchParams = useSearchParams();
  const configId =
    typeof params?.configId === 'string'
      ? decodeURIComponent(params.configId)
      : '';
  const revisionId = searchParams.get('revision');

  return (
    <ConfigDetailView configId={configId} requestedRevisionId={revisionId} />
  );
}

export default function FleetConfigurationDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <FleetTableSkeleton rows={6} />
        </div>
      }
    >
      <ConfigDetailPageContent />
    </Suspense>
  );
}
