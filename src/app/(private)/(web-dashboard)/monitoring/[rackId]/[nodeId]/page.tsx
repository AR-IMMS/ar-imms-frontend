'use client';

import { Suspense, use } from 'react';
import {
  MonitoringErrorState,
  MonitoringLoadingState,
} from '@/features/web-dashboard/monitoring/components/monitoring-loading-state';
import { MonitoringGrafanaWorkspace } from '@/features/web-dashboard/monitoring/components/monitoring-grafana-workspace';
import { NodeContextStrip } from '@/features/web-dashboard/monitoring/components/node-context-strip';
import { resolveMonitoringBinding } from '@/features/web-dashboard/monitoring/lib/monitoring-target-resolver';
import { useAssetQuery, useRackQuery } from '@/hooks/asset/use-asset-queries';
import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';
import { useFleetAgentRuntimeQuery } from '@/hooks/fleet/use-fleet-inventory-queries';
import { hasAnyPermission, hasPermission } from '@/lib/auth/auth-permissions';
import { useAuthStore } from '@/stores/auth-store';

interface Props {
  params: Promise<{
    rackId: string;
    nodeId: string;
  }>;
}

function NodeMonitoringContent({
  rackId,
  nodeId,
}: {
  rackId: string;
  nodeId: string;
}) {
  const user = useAuthStore((state) => state.user);
  const canReadAssets = hasPermission(user, 'asset:read');
  const canReadFleet = hasAnyPermission(user, ['fleet:read', 'agent:manage']);

  const assetQuery = useAssetQuery(nodeId, Boolean(nodeId));
  const rackQuery = useRackQuery(rackId, Boolean(rackId));
  const asset = assetQuery.data?.data;
  const rack = rackQuery.data?.data;
  const roomId = rack?.current_location?.room_id ?? '';
  const roomQuery = useRoomQuery(roomId, Boolean(roomId));

  const runtimeQuery = useFleetAgentRuntimeQuery(
    asset?.agent_id ?? '',
    Boolean(canReadFleet && asset?.agent_id)
  );

  if (assetQuery.isLoading && !asset) {
    return <MonitoringLoadingState message="Loading node context…" />;
  }

  if (assetQuery.isError || !asset) {
    return (
      <MonitoringErrorState
        title="Node not found"
        description={`Could not load asset metadata for node "${nodeId}".`}
        backHref={`/monitoring/${encodeURIComponent(rackId)}`}
        backLabel="Back to Rack"
      />
    );
  }

  const rackDisplayName = rack?.name ?? rackId;
  const binding = resolveMonitoringBinding({
    scope: 'node',
    rackId,
    rackName: rackDisplayName,
    nodeId: asset.id,
    nodeName: asset.name,
    agentId: asset.agent_id ?? null,
  });

  return (
    <MonitoringGrafanaWorkspace
      scope="node"
      title={asset.name}
      breadcrumbs={[
        { label: 'Infrastructure Monitoring', href: '/monitoring' },
        {
          label: rackDisplayName,
          href: `/monitoring/${encodeURIComponent(rackId)}`,
        },
        { label: asset.name },
      ]}
      binding={binding}
      contextStrip={
        <NodeContextStrip
          asset={asset}
          rackId={rackId}
          rackName={rackDisplayName}
          roomName={roomQuery.data?.data.name}
          agentRuntime={runtimeQuery.data?.data}
          isLoadingRuntime={runtimeQuery.isLoading}
          canReadAssets={canReadAssets}
          canReadFleet={canReadFleet}
          fallbackNotice={binding.fallbackNotice}
        />
      }
    />
  );
}

export default function NodeMonitoringPage({ params }: Props) {
  const { rackId, nodeId } = use(params);

  return (
    <Suspense
      fallback={<MonitoringLoadingState message="Loading node monitoring…" />}
    >
      <NodeMonitoringContent rackId={rackId} nodeId={nodeId} />
    </Suspense>
  );
}
