'use client';

import { useMemo, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import {
  buildGrafanaPanelUrlWithBase,
  type GrafanaTheme,
} from '@/lib/grafana/build-grafana-url';
import type {
  GrafanaPanelSpec,
  MonitoringRefreshOption,
} from '../lib/grafana-catalog';
import { useGrafanaBaseUrl } from '../lib/grafana-config-context';

interface GrafanaEmbedFrameProps {
  panel: GrafanaPanelSpec;
  dashboardUid: string;
  dashboardSlug: string;
  from: string;
  to: string;
  refresh: MonitoringRefreshOption;
  theme: GrafanaTheme;
  variables: Record<string, string>;
  onExpand: (_panel: GrafanaPanelSpec, _src: string) => void;
}

/** Blueprint CAD card embedding a single Grafana solo panel with quiet header and Focus Modal trigger. */
export function GrafanaEmbedFrame({
  panel,
  dashboardUid,
  dashboardSlug,
  from,
  to,
  refresh,
  theme,
  variables,
  onExpand,
}: GrafanaEmbedFrameProps) {
  const grafanaBaseUrl = useGrafanaBaseUrl();
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const { src, urlError } = useMemo(() => {
    try {
      const built = buildGrafanaPanelUrlWithBase(grafanaBaseUrl, {
        dashboardUid,
        dashboardSlug,
        panelId: panel.panelId,
        from,
        to,
        refresh,
        theme,
        timezone: 'browser',
        variables,
      });
      return { src: built, urlError: null as string | null };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Invalid Grafana URL';
      return { src: null as string | null, urlError: message };
    }
  }, [
    dashboardSlug,
    dashboardUid,
    from,
    grafanaBaseUrl,
    panel.panelId,
    refresh,
    theme,
    to,
    variables,
  ]);

  const isLoading = Boolean(src) && loadedSrc !== src;

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface-1">
      <header className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
        <h3 className="min-w-0 truncate text-xs font-medium text-foreground">
          {panel.title}
        </h3>
        {src ? (
          <button
            type="button"
            onClick={() => onExpand(panel, src)}
            aria-label={`Expand ${panel.title}`}
            title="Expand panel"
            className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Maximize2 className="size-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </header>

      <div
        className="relative w-full bg-surface-2"
        style={{ height: panel.height }}
      >
        {urlError || !src ? (
          <div className="flex h-full w-full items-center justify-center px-4 text-center text-xs text-critical">
            {urlError ?? 'Grafana URL unavailable.'}
          </div>
        ) : (
          <>
            {isLoading ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 animate-pulse bg-surface-2"
              />
            ) : null}
            <iframe
              src={src}
              title={panel.title}
              loading="lazy"
              onLoad={() => setLoadedSrc(src)}
              className="block h-full w-full border-0"
            />
          </>
        )}
      </div>
    </article>
  );
}
