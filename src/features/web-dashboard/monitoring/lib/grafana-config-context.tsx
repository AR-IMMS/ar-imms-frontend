'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { DEFAULT_GRAFANA_BASE_URL } from '@/lib/grafana/build-grafana-url';

const fallbackGrafanaBaseUrl =
  process.env.NEXT_PUBLIC_GRAFANA_BASE_URL?.trim() || DEFAULT_GRAFANA_BASE_URL;

const GrafanaConfigContext = createContext<string>(fallbackGrafanaBaseUrl);

interface GrafanaConfigProviderProps {
  grafanaBaseUrl: string;
  children: ReactNode;
}

/** Provides runtime-resolved Grafana base URL from the monitoring Server Layout to client panels. */
export function GrafanaConfigProvider({
  grafanaBaseUrl,
  children,
}: GrafanaConfigProviderProps) {
  return (
    <GrafanaConfigContext.Provider value={grafanaBaseUrl}>
      {children}
    </GrafanaConfigContext.Provider>
  );
}

/** Returns the validated Grafana base URL for client-side panel URL construction. */
export function useGrafanaBaseUrl(): string {
  return useContext(GrafanaConfigContext);
}
