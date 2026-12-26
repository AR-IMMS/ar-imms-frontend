'use client';

import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { ConfigBuilderView } from '@/features/web-dashboard/fleet-management/components/builder/config-builder-view';
import { FleetTableSkeleton } from '@/features/web-dashboard/fleet-management/components/shared/fleet-state-views';

function EditConfigurationPageContent() {
  const params = useParams<{ configId: string }>();
  const configId =
    typeof params?.configId === 'string'
      ? decodeURIComponent(params.configId)
      : '';

  return <ConfigBuilderView lifecycle="edit" configId={configId} />;
}

export default function FleetConfigurationEditPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <FleetTableSkeleton rows={8} />
        </div>
      }
    >
      <EditConfigurationPageContent />
    </Suspense>
  );
}
