'use client';

import Link from 'next/link';
import { ChevronRight, Clock, Radio } from 'lucide-react';
import {
  MONITORING_REFRESH_OPTIONS,
  MONITORING_TIME_RANGES,
  type MonitoringRefreshOption,
  type MonitoringTimeRangeId,
} from '../lib/grafana-catalog';

export interface MonitoringBreadcrumbItem {
  label: string;
  href?: string;
}

interface MonitoringToolbarProps {
  title: string;
  breadcrumbs: readonly MonitoringBreadcrumbItem[];
  scopeBadgeLabel: string;
  isFallbackScope: boolean;
  timeRange: MonitoringTimeRangeId;
  onTimeRangeChange: (_value: MonitoringTimeRangeId) => void;
  refreshInterval: MonitoringRefreshOption;
  onRefreshIntervalChange: (_value: MonitoringRefreshOption) => void;
}

/** Sticky Blueprint CAD header bar for Monitoring routes with breadcrumbs, time range, and auto-refresh selector. */
export function MonitoringToolbar({
  title,
  breadcrumbs,
  scopeBadgeLabel,
  isFallbackScope,
  timeRange,
  onTimeRangeChange,
  refreshInterval,
  onRefreshIntervalChange,
}: MonitoringToolbarProps) {
  const isAutoRefreshActive = refreshInterval !== 'off';

  return (
    <header className="shrink-0 border-b border-border bg-surface-1 px-4 py-3 md:px-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-1">
          <nav
            aria-label="Monitoring breadcrumb"
            className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"
          >
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <span
                  key={`${crumb.label}-${index}`}
                  className="inline-flex min-w-0 items-center gap-1"
                >
                  {index > 0 ? (
                    <ChevronRight
                      className="size-3.5 shrink-0 text-muted-foreground/60"
                      aria-hidden="true"
                    />
                  ) : null}
                  {crumb.href && !isLast ? (
                    <Link
                      href={crumb.href}
                      className="truncate rounded px-1 py-0.5 transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      aria-current={isLast ? 'page' : undefined}
                      className={
                        isLast
                          ? 'truncate font-medium text-foreground'
                          : 'truncate'
                      }
                    >
                      {crumb.label}
                    </span>
                  )}
                </span>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="truncate text-base font-semibold tracking-tight text-foreground md:text-lg">
              {title}
            </h1>
            <span
              className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-xs tabular-nums ${
                isFallbackScope
                  ? 'border-warning/40 bg-warning/10 text-warning'
                  : 'border-border bg-surface-2 text-muted-foreground'
              }`}
            >
              {scopeBadgeLabel}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
              <Clock className="size-3.5" aria-hidden="true" />
              Range
            </span>
            <div
              role="group"
              aria-label="Time range"
              className="inline-flex rounded-md border border-border bg-surface-2 p-0.5"
            >
              {MONITORING_TIME_RANGES.map((range) => {
                const isActive = range.id === timeRange;
                return (
                  <button
                    key={range.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onTimeRangeChange(range.id)}
                    className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isActive
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {range.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-surface-2 px-2.5 text-xs text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
            <Radio className="size-3.5 shrink-0" aria-hidden="true" />
            <span
              aria-hidden="true"
              className={`size-2 shrink-0 rounded-full ${
                isAutoRefreshActive ? 'bg-success' : 'bg-muted-foreground/40'
              }`}
            />
            <span className="shrink-0">Auto</span>
            <select
              aria-label="Auto-refresh interval"
              value={refreshInterval}
              onChange={(event) =>
                onRefreshIntervalChange(
                  event.target.value as MonitoringRefreshOption
                )
              }
              className="cursor-pointer bg-transparent font-mono text-xs font-medium text-foreground focus:outline-none"
            >
              {MONITORING_REFRESH_OPTIONS.map((option) => (
                <option
                  key={option.id}
                  value={option.id}
                  className="bg-surface-1 text-foreground"
                >
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </header>
  );
}
