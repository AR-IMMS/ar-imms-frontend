'use client';

import { resolveMonitoringBinding } from '../lib/monitoring-target-resolver';
import { MonitoringGrafanaWorkspace } from './monitoring-grafana-workspace';

const OVERVIEW_BREADCRUMBS = [{ label: 'Infrastructure Monitoring' }] as const;

/** Overview workspace mounting all 4 Grafana monitoring domains across `$__all` reporting hosts. */
export function OverviewMonitoringView() {
  const binding = resolveMonitoringBinding({ scope: 'overview' });

  return (
    <MonitoringGrafanaWorkspace
      scope="overview"
      title="Infrastructure Monitoring"
      breadcrumbs={OVERVIEW_BREADCRUMBS}
      binding={binding}
    />
  );
}
