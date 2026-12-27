import {
  type GrafanaPanelSpec,
  type GrafanaTabSpec,
  type MonitoringScope,
  type PanelLayoutKind,
  type ResolvedGrafanaTab,
} from './grafana-catalog-types';

export * from './grafana-catalog-types';

const ALL_SCOPES: readonly MonitoringScope[] = ['overview', 'rack', 'node'];
const AGGREGATE_SCOPES: readonly MonitoringScope[] = ['overview', 'rack'];

const HOST_DASHBOARD = { uid: 'arimms-fleet-host-infra', slug: '37ea3c6' };
const CONTAINER_DASHBOARD = { uid: 'arimms-container-docker', slug: '1998ce7' };
const TRACE_DASHBOARD = { uid: 'arimms-traces-service-red', slug: '52f153d' };
const PIPELINE_DASHBOARD = { uid: 'arimms-pipeline-health', slug: '4b68403' };

function p(
  dashboard: { uid: string; slug: string },
  panelId: string,
  title: string,
  layout: PanelLayoutKind,
  height: number,
  scopes?: readonly MonitoringScope[]
): GrafanaPanelSpec {
  return {
    id: `${dashboard.uid}:${panelId}`,
    panelId,
    title,
    dashboardUid: dashboard.uid,
    dashboardSlug: dashboard.slug,
    layout,
    height,
    scopes,
  };
}

export const GRAFANA_MONITORING_TABS: readonly GrafanaTabSpec[] = [
  {
    id: 'host',
    label: 'Host & Hardware',
    description: 'OS compute, memory, storage, network USE metrics & sensors',
    dashboardUid: HOST_DASHBOARD.uid,
    dashboardSlug: HOST_DASHBOARD.slug,
    defaultRefresh: '15s',
    defaultVariables: {
      os_type: '$__all',
      host: '$__all',
      node_id: '$__all',
      agent_id: '$__all',
      interval: '$__auto',
    },
    supportsHostVariable: true,
    scopes: ALL_SCOPES,
    sections: [
      {
        id: 'host-kpis',
        title: 'Summary KPIs',
        layout: 'kpi',
        panels: [
          p(HOST_DASHBOARD, 'panel-101', 'Reporting Hosts', 'kpi', 140, AGGREGATE_SCOPES),
          p(HOST_DASHBOARD, 'panel-102', 'OS Distribution', 'kpi', 140, AGGREGATE_SCOPES),
          p(HOST_DASHBOARD, 'panel-103', 'Host Uptime (Max)', 'kpi', 140),
          p(HOST_DASHBOARD, 'panel-104', 'Mean Host CPU Utilization', 'kpi', 140),
          p(HOST_DASHBOARD, 'panel-105', 'Mean Host RAM Utilization', 'kpi', 140),
          p(HOST_DASHBOARD, 'panel-106', 'Worst Disk Usage %', 'kpi', 140),
        ],
      },
      {
        id: 'host-compute',
        title: 'Compute & Saturation (USE)',
        layout: 'chart',
        panels: [
          p(HOST_DASHBOARD, 'panel-201', 'CPU Utilization Breakdown by State (%)', 'chart', 280),
          p(HOST_DASHBOARD, 'panel-202', 'CPU Load Average & Run-Queue Saturation', 'chart', 280),
          p(HOST_DASHBOARD, 'panel-203', 'Context Switches & Hardware Interrupts / sec', 'chart', 280),
        ],
      },
      {
        id: 'host-memory-storage',
        title: 'Memory & Storage (USE)',
        layout: 'chart',
        panels: [
          p(HOST_DASHBOARD, 'panel-301', 'Physical RAM & Swap / Paging Utilization (%)', 'chart', 280),
          p(HOST_DASHBOARD, 'panel-302', 'Disk Space Usage by Mount / Volume (%)', 'chart', 280),
          p(HOST_DASHBOARD, 'panel-303', 'Disk Throughput (Read / Write Bytes/s) & IOPS', 'chart', 280),
          p(HOST_DASHBOARD, 'panel-304', 'Disk Queue Saturation (Pending Operations)', 'chart', 280),
        ],
      },
      {
        id: 'host-network',
        title: 'Network Interfaces (USE)',
        layout: 'chart',
        panels: [
          p(HOST_DASHBOARD, 'panel-401', 'Network Bandwidth (Rx / Tx Bytes/s)', 'chart', 280),
          p(HOST_DASHBOARD, 'panel-402', 'Network Packets / sec', 'chart', 280),
          p(HOST_DASHBOARD, 'panel-403', 'Network Packet Drops & Errors / sec', 'chart', 280),
        ],
      },
      {
        id: 'host-sensors',
        title: 'Hardware Sensors',
        layout: 'chart',
        panels: [
          p(HOST_DASHBOARD, 'panel-501', 'CPU / GPU / System Temperatures (°C)', 'chart', 280),
          p(HOST_DASHBOARD, 'panel-502', 'Fan Speeds (RPM)', 'chart', 280),
          p(HOST_DASHBOARD, 'panel-503', 'Power Draw (W) & Rail Voltages (V)', 'chart', 280),
        ],
      },
    ],
  },
  {
    id: 'containers',
    label: 'Containers',
    description: 'Docker runtime containers, CPU, memory RSS, block I/O & network',
    dashboardUid: CONTAINER_DASHBOARD.uid,
    dashboardSlug: CONTAINER_DASHBOARD.slug,
    defaultRefresh: '15s',
    defaultVariables: { host: '$__all', container: '$__all' },
    supportsHostVariable: true,
    scopes: ALL_SCOPES,
    sections: [
      {
        id: 'container-kpis',
        title: 'Container KPIs',
        layout: 'kpi',
        panels: [
          p(CONTAINER_DASHBOARD, 'panel-1', 'Running Containers', 'kpi', 140),
          p(CONTAINER_DASHBOARD, 'panel-2', 'Running Containers per Host', 'kpi', 140, AGGREGATE_SCOPES),
        ],
      },
      {
        id: 'container-charts',
        title: 'Container Resource Utilization',
        layout: 'chart',
        panels: [
          p(CONTAINER_DASHBOARD, 'panel-3', 'Top Container Memory Limit Utilization (%)', 'chart', 280),
          p(CONTAINER_DASHBOARD, 'panel-4', 'Per-Container CPU Utilization (%)', 'chart', 280),
          p(CONTAINER_DASHBOARD, 'panel-5', 'Per-Container Memory RSS & Cache (Bytes)', 'chart', 280),
          p(CONTAINER_DASHBOARD, 'panel-6', 'Container Block I/O Read / Write Rate (Bytes/s)', 'chart', 280),
          p(CONTAINER_DASHBOARD, 'panel-7', 'Container Network Rx / Tx Rate (Bytes/s)', 'chart', 280),
        ],
      },
    ],
  },
  {
    id: 'traces',
    label: 'Traces & Services',
    description: 'Distributed traces, OTLP service RED metrics & Tempo waterfall',
    dashboardUid: TRACE_DASHBOARD.uid,
    dashboardSlug: TRACE_DASHBOARD.slug,
    defaultRefresh: '15s',
    defaultVariables: { host: '$__all', service: '$__all' },
    supportsHostVariable: true,
    scopes: ALL_SCOPES,
    sections: [
      {
        id: 'trace-explorer',
        title: 'Service Summary & Trace Explorer',
        layout: 'wide',
        panels: [
          p(TRACE_DASHBOARD, 'panel-8', 'Service Summary & Tempo Trace Explore Links', 'wide', 340),
          p(TRACE_DASHBOARD, 'panel-9', 'Recent Traces (Tempo TraceQL Search)', 'wide', 340),
        ],
      },
      {
        id: 'trace-kpis',
        title: 'Service RED KPIs',
        layout: 'kpi',
        panels: [
          p(TRACE_DASHBOARD, 'panel-1', 'Active Traced Services', 'kpi', 140),
          p(TRACE_DASHBOARD, 'panel-2', 'Total Span Rate (req/s)', 'kpi', 140),
          p(TRACE_DASHBOARD, 'panel-3', 'Overall Error Rate (%)', 'kpi', 140),
          p(TRACE_DASHBOARD, 'panel-4', 'Global P95 Latency', 'kpi', 140),
        ],
      },
      {
        id: 'trace-trends',
        title: 'RED Trends',
        layout: 'chart',
        panels: [
          p(TRACE_DASHBOARD, 'panel-5', 'Service Request Rate (RED - Rate)', 'chart', 280),
          p(TRACE_DASHBOARD, 'panel-6', 'Service Error Rate % (RED - Errors)', 'chart', 280),
          p(TRACE_DASHBOARD, 'panel-7', 'Service Latency Percentiles P50 / P95 / P99 (RED - Duration)', 'chart', 280),
        ],
      },
    ],
  },
  {
    id: 'pipeline',
    label: 'Telemetry Pipeline',
    description: 'OTel Collector gateway throughput, drop rates & Prometheus/Tempo export',
    dashboardUid: PIPELINE_DASHBOARD.uid,
    dashboardSlug: PIPELINE_DASHBOARD.slug,
    defaultRefresh: '5s',
    defaultVariables: { interval: '$__auto' },
    supportsHostVariable: false,
    scopes: ['overview'],
    sections: [
      {
        id: 'pipeline-kpis',
        title: 'Gateway Health KPIs',
        layout: 'kpi',
        panels: [
          p(PIPELINE_DASHBOARD, 'panel-1', 'OTel Gateway Scrape Status', 'kpi', 140),
          p(PIPELINE_DASHBOARD, 'panel-2', 'Metric Point Drop Rate (%)', 'kpi', 140),
          p(PIPELINE_DASHBOARD, 'panel-3', 'Span Drop Rate (%)', 'kpi', 140),
          p(PIPELINE_DASHBOARD, 'panel-4', 'OTel Gateway Memory RSS', 'kpi', 140),
        ],
      },
      {
        id: 'pipeline-throughput',
        title: 'Receiver & Exporter Throughput',
        layout: 'chart',
        panels: [
          p(PIPELINE_DASHBOARD, 'panel-5', 'Gateway Receiver Throughput — Metric Points', 'chart', 280),
          p(PIPELINE_DASHBOARD, 'panel-6', 'Gateway Receiver Throughput — Trace Spans', 'chart', 280),
          p(PIPELINE_DASHBOARD, 'panel-7', 'Exporter Delivery — Prometheus & Tempo', 'chart', 280),
          p(PIPELINE_DASHBOARD, 'panel-8', 'Queue Utilization, Batch Size & Collector Memory', 'chart', 280),
        ],
      },
      {
        id: 'pipeline-history',
        title: 'Scrape History',
        layout: 'wide',
        panels: [
          p(PIPELINE_DASHBOARD, 'panel-9', 'Telemetry Gateway Scrape History', 'wide', 340),
        ],
      },
    ],
  },
];

/** Returns tabs and deduplicated panels permitted for the given monitoring scope. */
export function getTabsForScope(scope: MonitoringScope): ResolvedGrafanaTab[] {
  return GRAFANA_MONITORING_TABS.filter((tab) =>
    tab.scopes.includes(scope)
  ).map((tab) => {
    const sections = tab.sections
      .map((section) => ({
        ...section,
        panels: section.panels.filter(
          (panel) => !panel.scopes || panel.scopes.includes(scope)
        ),
      }))
      .filter((section) => section.panels.length > 0);

    const panelCount = sections.reduce(
      (total, section) => total + section.panels.length,
      0
    );

    return {
      ...tab,
      sections,
      panelCount,
    };
  });
}

/** Resolves the requested tab query param against the tabs allowed for a scope. */
export function resolveActiveTab(
  tabs: readonly ResolvedGrafanaTab[],
  requestedTab?: string | null
): ResolvedGrafanaTab {
  const matched = tabs.find((tab) => tab.id === requestedTab);
  return matched ?? tabs[0];
}
