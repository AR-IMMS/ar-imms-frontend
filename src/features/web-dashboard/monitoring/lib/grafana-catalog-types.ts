export type MonitoringScope = 'overview' | 'rack' | 'node';

export type MonitoringTabId = 'host' | 'containers' | 'traces' | 'pipeline';

export type MonitoringTimeRangeId = '15m' | '1h' | '6h' | '24h' | '7d';

export type MonitoringRefreshOption = '5s' | '15s' | '30s' | 'off';

export type PanelLayoutKind = 'kpi' | 'chart' | 'wide';

export interface GrafanaPanelSpec {
  id: string;
  panelId: string;
  title: string;
  dashboardUid: string;
  dashboardSlug: string;
  layout: PanelLayoutKind;
  height: number;
  scopes?: readonly MonitoringScope[];
}

export interface GrafanaSectionSpec {
  id: string;
  title: string;
  layout: PanelLayoutKind;
  panels: readonly GrafanaPanelSpec[];
}

export interface GrafanaTabSpec {
  id: MonitoringTabId;
  label: string;
  description: string;
  dashboardUid: string;
  dashboardSlug: string;
  defaultRefresh: MonitoringRefreshOption;
  defaultVariables: Record<string, string>;
  supportsHostVariable: boolean;
  scopes: readonly MonitoringScope[];
  sections: readonly GrafanaSectionSpec[];
}

export interface ResolvedGrafanaTab extends GrafanaTabSpec {
  panelCount: number;
}

export const MONITORING_TIME_RANGES: ReadonlyArray<{
  id: MonitoringTimeRangeId;
  label: string;
  from: string;
  to: string;
}> = [
  { id: '15m', label: '15m', from: 'now-15m', to: 'now' },
  { id: '1h', label: '1h', from: 'now-1h', to: 'now' },
  { id: '6h', label: '6h', from: 'now-6h', to: 'now' },
  { id: '24h', label: '24h', from: 'now-24h', to: 'now' },
  { id: '7d', label: '7d', from: 'now-7d', to: 'now' },
];

export const MONITORING_REFRESH_OPTIONS: ReadonlyArray<{
  id: MonitoringRefreshOption;
  label: string;
}> = [
  { id: '5s', label: '5s' },
  { id: '15s', label: '15s' },
  { id: '30s', label: '30s' },
  { id: 'off', label: 'Off' },
];
