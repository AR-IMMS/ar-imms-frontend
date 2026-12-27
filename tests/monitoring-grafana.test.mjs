import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (error.code !== 'ERR_MODULE_NOT_FOUND' || !specifier.startsWith('.')) {
        throw error;
      }
      return next(specifier + '.ts', context);
    }
  },
});

const { buildGrafanaPanelUrlWithBase, DEFAULT_GRAFANA_BASE_URL, validateGrafanaBaseUrl } =
  await import('../src/lib/grafana/build-grafana-url.ts');
const { getTabsForScope, resolveActiveTab } = await import(
  '../src/features/web-dashboard/monitoring/lib/grafana-catalog.ts'
);
const { mergeGrafanaVariables, resolveMonitoringBinding } = await import(
  '../src/features/web-dashboard/monitoring/lib/monitoring-target-resolver.ts'
);

test('validateGrafanaBaseUrl rejects unsupported protocols and trims trailing slashes', () => {
  assert.equal(DEFAULT_GRAFANA_BASE_URL, 'http://100.85.87.94:13000');
  assert.equal(
    validateGrafanaBaseUrl('https://msi.tailfd1840.ts.net///'),
    'https://msi.tailfd1840.ts.net'
  );
  assert.throws(
    () => validateGrafanaBaseUrl('javascript:alert(1)'),
    /Invalid Grafana URL protocol/
  );
  assert.throws(() => validateGrafanaBaseUrl('   '), /not configured/);
});

test('buildGrafanaPanelUrlWithBase encodes d-solo path, variables, theme, and omits refresh when off', () => {
  const built = buildGrafanaPanelUrlWithBase('https://msi.tailfd1840.ts.net/', {
    dashboardUid: 'arimms-fleet-host-infra',
    dashboardSlug: '37ea3c6',
    panelId: 'panel-104',
    from: 'now-24h',
    to: 'now',
    refresh: '30s',
    theme: 'light',
    variables: {
      os_type: '$__all',
      host: 'worker-01',
    },
  });

  const parsed = new URL(built);
  assert.equal(parsed.origin, 'https://msi.tailfd1840.ts.net');
  assert.equal(
    parsed.pathname,
    '/d-solo/arimms-fleet-host-infra/37ea3c6'
  );
  assert.equal(parsed.searchParams.get('panelId'), 'panel-104');
  assert.equal(parsed.searchParams.get('from'), 'now-24h');
  assert.equal(parsed.searchParams.get('to'), 'now');
  assert.equal(parsed.searchParams.get('refresh'), '30s');
  assert.equal(parsed.searchParams.get('theme'), 'light');
  assert.equal(parsed.searchParams.get('var-os_type'), '$__all');
  assert.equal(parsed.searchParams.get('var-host'), 'worker-01');

  const offUrl = new URL(
    buildGrafanaPanelUrlWithBase('https://msi.tailfd1840.ts.net', {
      dashboardUid: 'arimms-pipeline-health',
      dashboardSlug: '4b68403',
      panelId: 'panel-1',
      refresh: 'off',
    })
  );
  assert.equal(offUrl.searchParams.has('refresh'), false);

  const defaultRefreshUrl = new URL(
    buildGrafanaPanelUrlWithBase(DEFAULT_GRAFANA_BASE_URL, {
      dashboardUid: 'arimms-fleet-host-infra',
      dashboardSlug: '37ea3c6',
      panelId: 'panel-104',
    })
  );
  assert.equal(defaultRefreshUrl.searchParams.get('refresh'), '15s');
});

test('grafana catalog deduplicates panels cleanly by monitoring scope', () => {
  const overviewTabs = getTabsForScope('overview');
  assert.deepEqual(
    overviewTabs.map((t) => [t.id, t.panelCount]),
    [
      ['host', 19],
      ['containers', 7],
      ['traces', 9],
      ['pipeline', 9],
    ]
  );

  const rackTabs = getTabsForScope('rack');
  assert.deepEqual(
    rackTabs.map((t) => [t.id, t.panelCount]),
    [
      ['host', 19],
      ['containers', 7],
      ['traces', 9],
    ]
  );

  const nodeTabs = getTabsForScope('node');
  assert.deepEqual(
    nodeTabs.map((t) => [t.id, t.panelCount]),
    [
      ['host', 17],
      ['containers', 6],
      ['traces', 9],
    ]
  );

  const nodeHostPanelIds = nodeTabs[0].sections.flatMap((s) =>
    s.panels.map((panel) => panel.panelId)
  );
  assert.equal(nodeHostPanelIds.includes('panel-101'), false);
  assert.equal(nodeHostPanelIds.includes('panel-102'), false);

  const nodeContainerPanelIds = nodeTabs[1].sections.flatMap((s) =>
    s.panels.map((panel) => panel.panelId)
  );
  assert.equal(nodeContainerPanelIds.includes('panel-2'), false);

  // Requesting pipeline tab on rack/node falls back cleanly to host
  assert.equal(resolveActiveTab(rackTabs, 'pipeline').id, 'host');
});

test('resolveMonitoringBinding defaults to $__all and switches cleanly when BE host is provided', () => {
  const nodeFallback = resolveMonitoringBinding({
    scope: 'node',
    rackId: 'rack-1',
    nodeId: 'node-1',
    agentId: 'agent-1',
  });
  assert.equal(nodeFallback.source, 'default_fallback');
  assert.equal(nodeFallback.variables.host, '$__all');
  assert.match(nodeFallback.fallbackNotice ?? '', /pending backend contract/i);

  const beMapped = resolveMonitoringBinding({
    scope: 'node',
    rackId: 'rack-1',
    nodeId: 'node-1',
    agentId: 'agent-1',
    beTelemetryHost: 'worker-01',
  });
  assert.equal(beMapped.source, 'be_contract');
  assert.equal(beMapped.variables.host, 'worker-01');
  assert.equal(beMapped.fallbackNotice, null);

  const overviewTabs = getTabsForScope('overview');
  const hostVars = mergeGrafanaVariables(overviewTabs[0], beMapped);
  const pipelineVars = mergeGrafanaVariables(overviewTabs[3], beMapped);
  assert.equal(hostVars.host, 'worker-01');
  assert.equal(hostVars.node_id, '$__all');
  assert.equal(hostVars.agent_id, '$__all');
  assert.equal(Object.hasOwn(pipelineVars, 'host'), false);
  assert.equal(pipelineVars.interval, '$__auto');
});
