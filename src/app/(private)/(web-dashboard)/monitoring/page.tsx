import { Suspense } from 'react';
import { MonitoringLoadingState } from '@/features/web-dashboard/monitoring/components/monitoring-loading-state';
import { OverviewMonitoringView } from '@/features/web-dashboard/monitoring/components/overview-monitoring-view';

export const metadata = {
  title: 'Infrastructure Monitoring - AR-IMMS',
  description:
    'Host infrastructure, container workloads, distributed traces, and telemetry pipeline health.',
};

export default function InfrastructureMonitoringPage() {
  return (
    <Suspense
      fallback={
        <MonitoringLoadingState message="Initializing infrastructure monitoring..." />
      }
    >
      <OverviewMonitoringView />
    </Suspense>
  );
}
