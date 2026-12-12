'use client';

import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useTheme } from 'next-themes';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { GrafanaTheme } from '@/lib/grafana/build-grafana-url';
import {
  getTabsForScope,
  MONITORING_REFRESH_OPTIONS,
  MONITORING_TIME_RANGES,
  resolveActiveTab,
  type GrafanaPanelSpec,
  type MonitoringRefreshOption,
  type MonitoringScope,
  type MonitoringTabId,
  type MonitoringTimeRangeId,
  type PanelLayoutKind,
} from '../lib/grafana-catalog';
import {
  mergeGrafanaVariables,
  type MonitoringTelemetryBinding,
} from '../lib/monitoring-target-resolver';
import { GrafanaEmbedFrame } from './grafana-embed-frame';
import { GrafanaPanelFocusModal } from './grafana-panel-focus-modal';
import {
  MonitoringToolbar,
  type MonitoringBreadcrumbItem,
} from './monitoring-toolbar';

interface MonitoringGrafanaWorkspaceProps {
  scope: MonitoringScope;
  title: string;
  breadcrumbs: readonly MonitoringBreadcrumbItem[];
  binding: MonitoringTelemetryBinding;
  contextStrip?: ReactNode;
}

const emptySubscribe = () => () => {};

function getSectionGridClass(layout: PanelLayoutKind, count: number): string {
  if (layout === 'kpi') {
    if (count <= 2) {
      return 'grid grid-cols-1 gap-3 sm:grid-cols-2';
    }
    if (count <= 4) {
      return 'grid grid-cols-2 gap-3 lg:grid-cols-4';
    }
    return 'grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6';
  }

  if (layout === 'wide') {
    return 'grid grid-cols-1 gap-4';
  }

  return 'grid grid-cols-1 gap-4 xl:grid-cols-2';
}

/** Shared Blueprint CAD monitoring workspace coordinating toolbar filters, tabs, and Grafana panel grids. */
export function MonitoringGrafanaWorkspace({
  scope,
  title,
  breadcrumbs,
  binding,
  contextStrip,
}: MonitoringGrafanaWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { resolvedTheme } = useTheme();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [timeRange, setTimeRange] = useState<MonitoringTimeRangeId>('1h');
  const [refreshOverride, setRefreshOverride] =
    useState<MonitoringRefreshOption | null>(null);
  const [focusedPanel, setFocusedPanel] = useState<{
    panel: GrafanaPanelSpec;
    src: string;
  } | null>(null);

  const tabs = useMemo(() => getTabsForScope(scope), [scope]);
  const activeTab = useMemo(
    () => resolveActiveTab(tabs, searchParams.get('tab')),
    [searchParams, tabs]
  );

  const effectiveRefresh = refreshOverride ?? activeTab.defaultRefresh;
  const activeRangeConfig =
    MONITORING_TIME_RANGES.find((item) => item.id === timeRange) ??
    MONITORING_TIME_RANGES[1];
  const activeRefreshLabel =
    MONITORING_REFRESH_OPTIONS.find((item) => item.id === effectiveRefresh)
      ?.label ?? effectiveRefresh;
  const grafanaTheme: GrafanaTheme =
    isHydrated && resolvedTheme === 'light' ? 'light' : 'dark';

  const resolvedVariables = useMemo(
    () => mergeGrafanaVariables(activeTab, binding),
    [activeTab, binding]
  );

  const handleSelectTab = (tabId: MonitoringTabId) => {
    const nextParams = new URLSearchParams(searchParams.toString());
    if (tabId === tabs[0]?.id) {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', tabId);
    }
    const queryString = nextParams.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <MonitoringToolbar
        title={title}
        breadcrumbs={breadcrumbs}
        scopeBadgeLabel={binding.scopeBadgeLabel}
        isFallbackScope={scope !== 'overview' && binding.source === 'default_fallback'}
        timeRange={timeRange}
        onTimeRangeChange={setTimeRange}
        refreshInterval={effectiveRefresh}
        onRefreshIntervalChange={setRefreshOverride}
      />

      <div className="shrink-0 border-b border-border bg-surface-1 px-4 md:px-6">
        <div
          role="tablist"
          aria-label="Monitoring telemetry domains"
          className="flex items-center gap-1 overflow-x-auto"
        >
          {tabs.map((tab) => {
            const isSelected = tab.id === activeTab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isSelected
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-xs tabular-nums ${
                    isSelected
                      ? 'bg-primary/15 text-primary'
                      : 'bg-surface-2 text-muted-foreground'
                  }`}
                >
                  {tab.panelCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="tabpanel"
        aria-label={activeTab.label}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-5"
      >
        <div className="mx-auto flex max-w-[1600px] flex-col gap-5">
          {contextStrip}

          {activeTab.sections.map((section) => {
            const gridClass = getSectionGridClass(
              section.layout,
              section.panels.length
            );
            const hasOddChartTail =
              section.layout === 'chart' &&
              section.panels.length > 1 &&
              section.panels.length % 2 === 1;

            return (
              <section key={section.id} aria-labelledby={`sec-${section.id}`}>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h2
                    id={`sec-${section.id}`}
                    className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    {section.title}
                  </h2>
                </div>

                <div className={gridClass}>
                  {section.panels.map((panel, idx) => {
                    const shouldSpanFull =
                      hasOddChartTail && idx === section.panels.length - 1;
                    return (
                      <div
                        key={panel.id}
                        className={shouldSpanFull ? 'xl:col-span-2' : undefined}
                      >
                        <GrafanaEmbedFrame
                          panel={panel}
                          dashboardUid={panel.dashboardUid}
                          dashboardSlug={panel.dashboardSlug}
                          from={activeRangeConfig.from}
                          to={activeRangeConfig.to}
                          refresh={effectiveRefresh}
                          theme={grafanaTheme}
                          variables={resolvedVariables}
                          onExpand={(targetPanel, src) =>
                            setFocusedPanel({ panel: targetPanel, src })
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {focusedPanel ? (
        <GrafanaPanelFocusModal
          title={focusedPanel.panel.title}
          src={focusedPanel.src}
          scopeBadgeLabel={binding.scopeBadgeLabel}
          timeRangeLabel={activeRangeConfig.label}
          refreshLabel={activeRefreshLabel}
          onClose={() => setFocusedPanel(null)}
        />
      ) : null}
    </div>
  );
}
