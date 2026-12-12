'use client';

import { Suspense, use } from 'react';
import {
  MonitoringErrorState,
  MonitoringLoadingState,
} from '@/features/web-dashboard/monitoring/components/monitoring-loading-state';
import { MonitoringGrafanaWorkspace } from '@/features/web-dashboard/monitoring/components/monitoring-grafana-workspace';
import { RackContextStrip } from '@/features/web-dashboard/monitoring/components/rack-context-strip';
import { resolveMonitoringBinding } from '@/features/web-dashboard/monitoring/lib/monitoring-target-resolver';
import {
  useAssetListQuery,
  useRackQuery,
} from '@/hooks/asset/use-asset-queries';
import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';

interface Props {
  params: Promise<{
    rackId: string;
  }>;
}

function RackMonitoringContent({ rackId }: { rackId: string }) {
  const rackQuery = useRackQuery(rackId, Boolean(rackId));
  const rack = rackQuery.data?.data;
  const roomId = rack?.current_location?.room_id ?? '';
  const roomQuery = useRoomQuery(roomId, Boolean(roomId));
  const assetsQuery = useAssetListQuery(
    { rack_id: rackId, page_size: 100 },
    Boolean(rackId)
  );

  if (rackQuery.isLoading && !rack) {
    return <MonitoringLoadingState message="Loading rack context…" />;
  }

  if (rackQuery.isError || !rack) {
    return (
      <MonitoringErrorState
        title="Rack not found"
        description={`Could not load topology details for rack "${rackId}".`}
        backHref="/monitoring"
        backLabel="Back to Infrastructure Monitoring"
      />
    );
  }

  const binding = resolveMonitoringBinding({
    scope: 'rack',
    rackId: rack.id,
    rackName: rack.name,
  });

  const nodes = assetsQuery.data?.data ?? [];

  return (
    <MonitoringGrafanaWorkspace
      scope="rack"
      title={rack.name}
      breadcrumbs={[
        { label: 'Infrastructure Monitoring', href: '/monitoring' },
        { label: rack.name },
      ]}
      binding={binding}
      contextStrip={
        <RackContextStrip
          rack={rack}
          roomName={roomQuery.data?.data.name}
          nodes={nodes}
          isLoadingNodes={assetsQuery.isLoading}
          fallbackNotice={binding.fallbackNotice}
        />
      }
    />
  );
}

export default function RackMonitoringPage({ params }: Props) {
  const { rackId } = use(params);

  return (
    <Suspense
      fallback={<MonitoringLoadingState message="Loading rack monitoring…" />}
    >
      <RackMonitoringContent rackId={rackId} />
    </Suspense>
  );
}
