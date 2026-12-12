import 'server-only';

import {
  buildGrafanaPanelUrlWithBase,
  DEFAULT_GRAFANA_BASE_URL,
  type GrafanaPanelOptions,
  type GrafanaTheme,
  validateGrafanaBaseUrl,
} from './build-grafana-url';

export {
  buildGrafanaPanelUrlWithBase,
  DEFAULT_GRAFANA_BASE_URL,
  type GrafanaPanelOptions,
  type GrafanaTheme,
  validateGrafanaBaseUrl,
};

/** Resolves and validates the Grafana base URL from runtime or public environment config. */
export function getGrafanaBaseUrl(): string {
  const configured =
    process.env.GRAFANA_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_GRAFANA_BASE_URL?.trim() ||
    DEFAULT_GRAFANA_BASE_URL;

  return validateGrafanaBaseUrl(configured);
}

/** Builds a Grafana solo-panel embed URL on the server using runtime Grafana configuration. */
export function buildGrafanaPanelUrl(options: GrafanaPanelOptions): string {
  return buildGrafanaPanelUrlWithBase(getGrafanaBaseUrl(), options);
}
