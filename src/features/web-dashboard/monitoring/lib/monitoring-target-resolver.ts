import type { MonitoringScope, ResolvedGrafanaTab } from './grafana-catalog';

export type MonitoringBindingSource = 'be_contract' | 'default_fallback';

export interface MonitoringTargetInput {
  scope: MonitoringScope;
  rackId?: string;
  rackName?: string;
  nodeId?: string;
  nodeName?: string;
  agentId?: string | null;
  /** Future BE telemetry contract hook: Grafana host value mapped to this rack/node/agent. */
  beTelemetryHost?: string | null;
  /** Future BE telemetry contract hook: additional Grafana template variables from backend. */
  beVariables?: Record<string, string>;
}

export interface MonitoringTelemetryBinding {
  scope: MonitoringScope;
  source: MonitoringBindingSource;
  hostValue: string;
  variables: Record<string, string>;
  scopeBadgeLabel: string;
  fallbackNotice: string | null;
}

/**
 * Resolves Grafana template variable bindings for the active monitoring scope.
 * Defaults safely to `$__all` until BE supplies node/agent -> telemetry host mappings.
 */
export function resolveMonitoringBinding(
  input: MonitoringTargetInput
): MonitoringTelemetryBinding {
  const explicitHost = input.beTelemetryHost?.trim();
  const extraVars = input.beVariables ?? {};
  const hasBeVars = Object.keys(extraVars).length > 0;

  if (explicitHost || hasBeVars) {
    const hostValue = explicitHost || extraVars.host || '$__all';
    const variables: Record<string, string> = {
      ...extraVars,
      host: hostValue,
    };

    return {
      scope: input.scope,
      source: 'be_contract',
      hostValue,
      variables,
      scopeBadgeLabel:
        hostValue === '$__all' ? 'All Hosts · $__all' : `Host · ${hostValue}`,
      fallbackNotice: null,
    };
  }

  if (input.scope === 'overview') {
    return {
      scope: 'overview',
      source: 'default_fallback',
      hostValue: '$__all',
      variables: { host: '$__all' },
      scopeBadgeLabel: 'All Hosts · $__all',
      fallbackNotice: null,
    };
  }

  if (input.scope === 'rack') {
    return {
      scope: 'rack',
      source: 'default_fallback',
      hostValue: '$__all',
      variables: { host: '$__all' },
      scopeBadgeLabel: 'Default Scope · $__all',
      fallbackNotice:
        'Rack-level telemetry host filtering is pending backend mapping; displaying default Grafana scope ($__all).',
    };
  }

  return {
    scope: 'node',
    source: 'default_fallback',
    hostValue: '$__all',
    variables: { host: '$__all' },
    scopeBadgeLabel: 'Default Scope · $__all',
    fallbackNotice: input.agentId
      ? 'Agent-to-telemetry host mapping is pending backend contract; displaying default Grafana scope ($__all).'
      : 'No monitoring agent is linked to this node yet; displaying default Grafana scope ($__all).',
  };
}

/** Merges tab defaults with target bindings, keeping global dashboards free of `var-host`. */
export function mergeGrafanaVariables(
  tab: Pick<ResolvedGrafanaTab, 'defaultVariables' | 'supportsHostVariable'>,
  binding: MonitoringTelemetryBinding
): Record<string, string> {
  if (!tab.supportsHostVariable) {
    const nonHostVariables: Record<string, string> = {};
    for (const [key, value] of Object.entries(binding.variables)) {
      if (key !== 'host') {
        nonHostVariables[key] = value;
      }
    }
    return {
      ...tab.defaultVariables,
      ...nonHostVariables,
    };
  }

  return {
    ...tab.defaultVariables,
    ...binding.variables,
  };
}
