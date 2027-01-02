export const DEFAULT_GRAFANA_BASE_URL = 'https://msi.tailfd1840.ts.net';

export type GrafanaTheme = 'light' | 'dark';

export interface GrafanaPanelOptions {
  dashboardUid: string;
  dashboardSlug: string;
  panelId: number | string;
  orgId?: number;
  from?: string;
  to?: string;
  refresh?: string;
  theme?: GrafanaTheme;
  timezone?: string;
  variables?: Record<string, string>;
}

/** Validates that the Grafana base URL uses http or https and returns it without trailing slashes. */
export function validateGrafanaBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim();
  if (!trimmed) {
    throw new Error('GRAFANA_BASE_URL is not configured');
  }

  const parsed = new URL(trimmed);
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Invalid Grafana URL protocol');
  }

  return trimmed.replace(/\/+$/, '');
}

/** Builds a Grafana solo-panel embed URL against an explicit validated base URL. */
export function buildGrafanaPanelUrlWithBase(
  baseUrl: string,
  options: GrafanaPanelOptions
): string {
  const normalizedBase = validateGrafanaBaseUrl(baseUrl);
  const url = new URL(
    `d-solo/${encodeURIComponent(options.dashboardUid)}/${encodeURIComponent(options.dashboardSlug)}`,
    `${normalizedBase}/`
  );

  const searchParams = new URLSearchParams({
    orgId: String(options.orgId ?? 1),
    panelId: String(options.panelId),
    from: options.from ?? 'now-1h',
    to: options.to ?? 'now',
    theme: options.theme ?? 'dark',
    timezone: options.timezone ?? 'browser',
  });

  const refresh = options.refresh === undefined ? '15s' : options.refresh.trim();
  if (refresh && refresh.toLowerCase() !== 'off') {
    searchParams.set('refresh', refresh);
  }

  url.search = searchParams.toString();

  for (const [key, value] of Object.entries(options.variables ?? {})) {
    const normalizedKey = key.trim();
    if (normalizedKey) {
      url.searchParams.set(`var-${normalizedKey}`, value);
    }
  }

  return url.toString();
}
