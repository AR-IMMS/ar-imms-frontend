import type { ReactNode } from 'react';
import { connection } from 'next/server';
import { getGrafanaBaseUrl } from '@/lib/grafana';
import { MonitoringShell } from '@/features/web-dashboard/monitoring/components/monitoring-shell';

/** Server layout resolving runtime Grafana configuration before rendering the monitoring workspace shell. */
export default async function MonitoringDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const grafanaBaseUrl = getGrafanaBaseUrl();

  return (
    <MonitoringShell grafanaBaseUrl={grafanaBaseUrl}>
      {children}
    </MonitoringShell>
  );
}
