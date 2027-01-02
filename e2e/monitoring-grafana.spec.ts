import { expect, test, type Page } from '@playwright/test';

const PRINCIPAL = {
  user_id: 'user-admin-1',
  username: 'it-admin',
  email: 'it-admin@example.test',
  display_name: 'IT Admin',
  role: 'IT_ADMIN',
  status: 'ACTIVE',
  effective_permissions: [
    'monitoring:read',
    'asset:read',
    'fleet:read',
    'agent:manage',
  ],
  must_change_password: false,
  presence_status: 'ONLINE',
  presence_preference: 'AUTOMATIC',
};

const SITE = {
  id: 'site-1',
  name: 'Site Alpha',
  data_center_id: 'dc-default',
};

const ROOM = {
  id: 'room-1',
  name: 'Room 101',
  site_id: 'site-1',
  status: 'ACTIVE',
  width_mm: 4000,
  depth_mm: 3000,
  grid_snap_mm: 1000,
  layout_revision: 1,
  walkway_cells: [],
};

const RACK = {
  id: 'rack-1',
  name: 'Rack A1',
  u_capacity: 42,
  status: 'ACTIVE',
  location_label: 'C0·R0',
  current_location: {
    room_id: 'room-1',
    column: 0,
    row: 0,
    rotation: 0,
  },
};

const NODE_ONE = {
  id: 'node-01',
  name: 'Compute Node 01',
  asset_type: 'NODE',
  model_id: null,
  manufacturer_serial_number: 'SN-01',
  lifecycle_state: 'ACTIVE',
  agent_id: 'agent-01',
  current_placement: {
    rack_id: 'rack-1',
    u_position: 1,
  },
};

const NODE_TWO = {
  id: 'node-02',
  name: 'Compute Node 02',
  asset_type: 'NODE',
  model_id: null,
  manufacturer_serial_number: 'SN-02',
  lifecycle_state: 'MAINTENANCE',
  agent_id: null,
  current_placement: {
    rack_id: 'rack-1',
    u_position: 2,
  },
};

const AGENT_RUNTIME = {
  agent_id: 'agent-01',
  live: true,
  os: 'linux',
  advertised_capabilities: ['metrics', 'traces'],
  available_components: { complete: true, items: [] },
};

async function setupMonitoringMocks(page: Page) {
  await page.route('https://msi.tailfd1840.ts.net/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<!doctype html><html><body>Grafana Panel Stub</body></html>',
    });
  });

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const pathname = url.pathname;

    if (
      request.method() === 'POST' &&
      (pathname === '/api/v1/auth/login' || pathname === '/api/v1/auth/refresh')
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            access_token: 'mock-access-token',
            refresh_token: 'mock-refresh-token',
            token_type: 'Bearer',
            expires_in: 900,
            refresh_expires_at: '2027-01-01T00:00:00Z',
            must_change_password: false,
          },
          meta: { request_id: 'mock-auth' },
        }),
      });
      return;
    }

    if (request.method() === 'GET' && pathname === '/api/v1/auth/me') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: PRINCIPAL,
          meta: { request_id: 'mock-me' },
        }),
      });
      return;
    }

    if (
      request.method() === 'POST' &&
      pathname === '/api/v1/auth/me/presence/heartbeat'
    ) {
      await route.fulfill({ status: 204 });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === '/api/v1/asset-topology/data-centers/default'
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: { id: 'dc-default', name: 'Primary DC' } }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === '/api/v1/asset-topology/data-centers/dc-default/sites'
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: [SITE] }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === `/api/v1/asset-topology/sites/${SITE.id}/rooms`
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: [ROOM] }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === `/api/v1/asset-topology/rooms/${ROOM.id}`
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: ROOM }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === `/api/v1/asset-topology/rooms/${ROOM.id}/racks`
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: [RACK] }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === `/api/v1/asset-topology/racks/${RACK.id}`
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: RACK }),
      });
      return;
    }

    if (request.method() === 'GET' && pathname === '/api/v1/asset-topology/assets') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [NODE_ONE, NODE_TWO],
          pagination: { type: 'cursor', next_cursor: null },
          meta: { request_id: 'mock-assets' },
        }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === `/api/v1/asset-topology/assets/${NODE_ONE.id}`
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: NODE_ONE,
          meta: { request_id: 'mock-asset' },
        }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === `/api/v1/fleet/agents/${NODE_ONE.agent_id}/runtime`
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: AGENT_RUNTIME,
          meta: { request_id: 'mock-runtime' },
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [],
        pagination: { type: 'cursor', next_cursor: null },
        meta: { request_id: 'mock-default' },
      }),
    });
  });
}

async function loginAsMonitoringUser(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email or username').fill(PRINCIPAL.email);
  await page
    .getByRole('textbox', { name: 'Password', exact: true })
    .fill('password-123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
}

test.describe('Grafana Embedded Infrastructure Monitoring', () => {
  test('Overview mounts 4 tabs, syncs filters & Focus Modal, and omits Refresh now / Open in Grafana', async ({
    page,
  }) => {
    await setupMonitoringMocks(page);
    await loginAsMonitoringUser(page);

    await page.goto('/monitoring');
    await expect(
      page.getByRole('heading', { name: 'Infrastructure Monitoring' })
    ).toBeVisible();

    await expect(page.getByRole('button', { name: /refresh now/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /open in grafana/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /open in grafana/i })).toHaveCount(0);

    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(4);
    await expect(page.locator('iframe')).toHaveCount(19);

    const firstHostSrc = await page.locator('iframe').first().getAttribute('src');
    expect(firstHostSrc).toContain(
      'https://msi.tailfd1840.ts.net/d-solo/arimms-fleet-host-infra/37ea3c6'
    );
    expect(firstHostSrc).toContain('var-host=%24__all');

    await page.getByRole('button', { name: '24h', exact: true }).click();
    await page.getByLabel('Auto-refresh interval').selectOption('30s');
    const updatedSrc = await page.locator('iframe').first().getAttribute('src');
    expect(updatedSrc).toContain('from=now-24h');
    expect(updatedSrc).toContain('refresh=30s');

    await page.getByLabel('Auto-refresh interval').selectOption('off');
    const offSrc = await page.locator('iframe').first().getAttribute('src');
    expect(offSrc).not.toContain('refresh=');

    await page.getByRole('tab', { name: /Containers/i }).click();
    await expect(page.locator('iframe')).toHaveCount(7);
    expect(await page.locator('iframe').first().getAttribute('src')).toContain(
      'arimms-container-docker/1998ce7'
    );

    await page.getByRole('tab', { name: /Telemetry Pipeline/i }).click();
    await expect(page.locator('iframe')).toHaveCount(9);
    const pipelineSrc = await page.locator('iframe').first().getAttribute('src');
    expect(pipelineSrc).toContain('arimms-pipeline-health/4b68403');
    expect(pipelineSrc).not.toContain('var-host=');

    await page.getByRole('button', { name: /Expand OTel Gateway Scrape Status/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('link', { name: /open in grafana/i })).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Close modal' }).click();
    await expect(dialog).toBeHidden();
  });

  test('Rack view shows Context Strip with placed nodes and navigates cleanly to Node view with deduplicated tabs', async ({
    page,
  }) => {
    await setupMonitoringMocks(page);
    await loginAsMonitoringUser(page);

    await page.goto(`/monitoring/${RACK.id}`);
    await expect(page.getByRole('heading', { name: RACK.name })).toBeVisible();
    await expect(page.getByRole('tab')).toHaveCount(3);
    await expect(page.getByRole('tab', { name: /Telemetry Pipeline/i })).toHaveCount(0);

    const contextStrip = page.getByRole('region', { name: 'Rack context' });
    await expect(contextStrip).toContainText('Compute Node 01');
    await expect(contextStrip).toContainText('Compute Node 02');
    await expect(contextStrip.getByRole('link', { name: 'Telemetry Pipeline' })).toHaveAttribute(
      'href',
      '/monitoring?tab=pipeline'
    );

    await contextStrip.getByRole('link', { name: /Compute Node 01/i }).click();
    await page.waitForURL(`**/monitoring/${RACK.id}/${NODE_ONE.id}`);

    await expect(
      page.getByRole('heading', { name: NODE_ONE.name })
    ).toBeVisible();
    const nodeStrip = page.getByRole('region', { name: 'Node telemetry context' });
    await expect(nodeStrip).toContainText('Room 101 · Rack A1 · U1');
    await expect(nodeStrip).toContainText('Live · linux');
    await expect(nodeStrip.getByRole('link', { name: 'Assets' })).toHaveAttribute(
      'href',
      '/assets'
    );
    await expect(nodeStrip.getByRole('link', { name: 'Fleet Agent' })).toHaveAttribute(
      'href',
      '/fleet'
    );

    await expect(page.getByRole('tab')).toHaveCount(3);
    await expect(page.locator('iframe')).toHaveCount(17);
    await expect(page.getByRole('heading', { name: 'Reporting Hosts' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'OS Distribution' })).toHaveCount(0);

    await page.getByRole('tab', { name: /Containers/i }).click();
    await expect(page.locator('iframe')).toHaveCount(6);
    await expect(
      page.getByRole('heading', { name: 'Running Containers per Host' })
    ).toHaveCount(0);
  });

  test('Node view auto-binds Grafana var-host from Asset Graph hostname and renders firing alert cross-links', async ({
    page,
  }) => {
    await setupMonitoringMocks(page);

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            ...PRINCIPAL,
            effective_permissions: [
              ...PRINCIPAL.effective_permissions,
              'incident:read',
            ],
          },
          meta: { request_id: 'mock-me-with-incident' },
        }),
      });
    });

    await page.route(/\/api\/v1\/asset-graph(?:\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            graph_version: 'abc123def456',
            generated_at: '2026-12-19T08:00:00Z',
            nodes: [
              {
                asset_ref: 'asset:node-01',
                kind: 'NODE',
                name: 'Compute Node 01',
                site_id: SITE.id,
                room_id: ROOM.id,
                rack_id: RACK.id,
                asset_id: NODE_ONE.id,
                agent_id: NODE_ONE.agent_id,
                hostname: 'srv-node-01',
                lifecycle_state: 'ACTIVE',
              },
            ],
            edges: [],
          },
          meta: { request_id: 'mock-graph' },
        }),
      });
    });

    await page.route(/\/api\/v1\/monitoring\/alerts(?:\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              alert_id: 'alt-1',
              fingerprint: 'fp-1',
              rule_uid: 'high_cpu',
              signal_class: 'metric',
              asset_ref: 'asset:node-01',
              link_status: 'LINKED',
              incident_id: 'inc-1',
              severity: 'HIGH',
              status: 'firing',
              starts_at: '2026-12-19T07:55:00Z',
              ends_at: null,
              last_seen_at: '2026-12-19T08:00:00Z',
              occurrence_count: 2,
              labels: { host: 'srv-node-01' },
            },
          ],
          pagination: { type: 'cursor', next_cursor: null },
          meta: { request_id: 'mock-alerts' },
        }),
      });
    });

    await loginAsMonitoringUser(page);
    await page.goto(`/monitoring/${RACK.id}/${NODE_ONE.id}`);

    await expect(page.getByText('Host · srv-node-01')).toBeVisible();
    const firstSrc = await page.locator('iframe').first().getAttribute('src');
    expect(firstSrc).toContain('var-host=srv-node-01');

    const nodeStrip = page.getByRole('region', { name: 'Node telemetry context' });
    await expect(nodeStrip).toContainText('Host: srv-node-01');
    await expect(nodeStrip).toContainText('Ref: asset:node-01');
    await expect(nodeStrip.getByRole('link', { name: /1 firing/i })).toHaveAttribute(
      'href',
      '/incidents/alerts?asset_ref=asset%3Anode-01&status=firing'
    );
    await expect(nodeStrip.getByRole('link', { name: 'Incidents' })).toHaveAttribute(
      'href',
      '/incidents?asset_ref=asset%3Anode-01'
    );
    await expect(nodeStrip.getByRole('link', { name: 'Asset Graph' })).toHaveAttribute(
      'href',
      '/incidents/graph?root=asset%3Anode-01'
    );
  });
});
