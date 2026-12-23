import { expect, test, type Page } from '@playwright/test';

const ADMIN_IDENTIFIER = process.env.IAM_E2E_ADMIN_IDENTIFIER;
const ADMIN_PASSWORD = process.env.IAM_E2E_ADMIN_PASSWORD;

test.beforeEach(() => {
  if (!ADMIN_IDENTIFIER || !ADMIN_PASSWORD) {
    test.skip(
      true,
      'Set IAM_E2E_ADMIN_IDENTIFIER and IAM_E2E_ADMIN_PASSWORD to run Fleet Phase 1 E2E tests.'
    );
  }
});

test('Phase 1 live BE: sidebar sub-nav, 4 summary cards, and live /fleet responses', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  const fleetHttpErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 400 && res.url().includes('/api/v1/fleet')) {
      fleetHttpErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);

  const sidebar = page.locator('aside[aria-label="Primary sidebar"]');
  await expect(sidebar.getByRole('link', { name: 'Fleet' })).toBeVisible();
  await sidebar.getByRole('link', { name: 'Fleet' }).click();
  await page.waitForURL('**/fleet');

  for (const label of [
    'Inventory',
    'Configurations',
    'Deployments',
    'Policies',
    'Audit Log',
  ]) {
    await expect(
      sidebar.getByRole('link', { name: label, exact: true })
    ).toBeVisible();
  }

  await expect(
    page.getByRole('heading', { name: 'Fleet Inventory' })
  ).toBeVisible();
  await expect(page.getByText('Total Enrolled Agents')).toBeVisible();
  await expect(page.getByText('OpAMP Session Breakdown')).toBeVisible();
  await expect(page.getByText('Config Sync Health')).toBeVisible();
  await expect(page.getByText('Trust & Assignment')).toBeVisible();

  await sidebar
    .getByRole('link', { name: 'Configurations', exact: true })
    .click();
  await page.waitForURL('**/fleet/configurations');
  await expect(
    sidebar.getByRole('link', { name: 'Configurations', exact: true })
  ).toHaveAttribute('aria-current', 'page');

  await sidebar.getByRole('link', { name: 'Inventory', exact: true }).click();
  await page.waitForURL('**/fleet');

  const rowCount = await page.locator('tbody tr').count();
  if (rowCount > 0) {
    await page.locator('tbody tr').first().locator('td').nth(1).click();
    await expect(page.getByRole('dialog').first()).toBeVisible();
    await page.getByLabel('Close agent detail panel').click();
  }

  const darkOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );
  await page.evaluate(() => document.documentElement.classList.add('light'));
  const lightOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );

  expect(darkOverflow).toBe(false);
  expect(lightOverflow).toBe(false);
  expect(fleetHttpErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('Phase 1 contract 9cb4565: summary KPIs, agent table, filters, bulk bar, and enroll + sync', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const fleetHttpErrors: string[] = [];
  page.on('console', (msg) => {
    const text = msg.text();
    if (msg.type() === 'error' && !text.includes('status of 404')) {
      consoleErrors.push(text);
    }
  });
  page.on('response', (res) => {
    const url = res.url();
    if (
      res.status() >= 400 &&
      (url.includes('/api/v1/fleet') ||
        url.includes('/api/v1/agent-fleet-invitations') ||
        url.includes('/_next/'))
    ) {
      fleetHttpErrors.push(`${res.status()} ${url}`);
    }
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  const seenAgentUrls: string[] = [];
  let invitationIdempotencyKey: string | undefined;
  let capturedInvitationBody: Record<string, unknown> | undefined;

  await page.route('**/api/v1/fleet/agents/summary', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          generated_at: '2026-12-10T18:00:00Z',
          lifecycle: {
            total_agents: 10,
            active_nodes: 9,
            recently_enrolled_24h: 2,
            pending_invitations: 1,
            by_trust_status: { ACTIVE: 9, REVOKED: 1, UNKNOWN: 0 },
          },
          connectivity: {
            by_status: { ONLINE: 8, OFFLINE: 1, UNKNOWN: 0 },
            online_rate: 0.89,
            stale_24h: 1,
          },
          configuration: {
            by_state: {
              CONVERGED: 7,
              PENDING: 1,
              ERROR: 1,
              UNASSIGNED: 1,
            },
          },
        },
        meta: { request_id: 'req_summary' },
      }),
    });
  });

  await page.route('**/api/v1/fleet/agents*', async (route) => {
    const reqUrl = new URL(route.request().url());
    if (reqUrl.pathname !== '/api/v1/fleet/agents') {
      await route.continue();
      return;
    }

    seenAgentUrls.push(reqUrl.search);
    const isPage2 = reqUrl.searchParams.get('cursor') === 'cursor-p2';
    const body = isPage2
      ? {
          data: [
            {
              agent_id: '33333333-3333-4333-8333-333333333333',
              trust_status: 'ACTIVE',
              hostname: 'edge-lin-02.dc1.local',
              primary_ip: '10.0.1.15',
              os: 'linux',
              os_version: 'Ubuntu 22.04 LTS',
              env: 'prod',
              collector_version: '1.4.2',
              connectivity: 'ONLINE',
              last_seen_at: new Date().toISOString(),
              config_state: 'CONVERGED',
              managed_by: 'POLICY',
              policy: { id: 'pol-1', name: 'Linux-Web' },
              node: {
                id: '44444444-4444-4444-8444-444444444444',
                name: 'edge-lin-02',
              },
              asset_association: {
                asset_association_id: 'fleet:assoc-03',
                association_status: 'ACTIVE',
              },
            },
          ],
          meta: { request_id: 'req_p2' },
          pagination: { type: 'cursor', next_cursor: null },
        }
      : {
          data: [
            {
              agent_id: '11111111-1111-4111-8111-111111111111',
              trust_status: 'ACTIVE',
              hostname: 'edge-lin-01.dc1.local',
              primary_ip: '10.0.1.12',
              os: 'linux',
              os_version: 'Ubuntu 22.04 LTS',
              env: 'prod',
              collector_version: '1.4.2',
              connectivity: 'ONLINE',
              last_seen_at: new Date().toISOString(),
              config_state: 'CONVERGED',
              managed_by: 'POLICY',
              policy: { id: 'pol-1', name: 'Linux-Web' },
              node: {
                id: 'aaaa1111-1111-4111-8111-111111111111',
                name: 'edge-lin-01',
              },
              asset_association: {
                asset_association_id: 'fleet:assoc-01',
                association_status: 'ACTIVE',
              },
            },
            {
              agent_id: '22222222-2222-4222-8222-222222222222',
              trust_status: 'ACTIVE',
              hostname: 'laptop-it',
              primary_ip: '192.168.1.10',
              os: 'windows',
              os_version: 'Windows 11 Pro',
              env: 'dev',
              collector_version: '1.4.1',
              connectivity: 'OFFLINE',
              last_seen_at: new Date(Date.now() - 4 * 60_000).toISOString(),
              config_state: 'ERROR',
              managed_by: 'MANUAL',
              policy: null,
              node: {
                id: 'bbbb2222-2222-4222-8222-222222222222',
                name: 'win-box-01',
              },
              asset_association: {
                asset_association_id: 'fleet:assoc-02',
                association_status: 'ACTIVE',
              },
            },
          ],
          meta: { request_id: 'req_p1' },
          pagination: { type: 'cursor', next_cursor: 'cursor-p2' },
        };

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });

  await page.route('**/api/v1/asset-topology/assets*', async (route) => {
    const reqUrl = new URL(route.request().url());
    if (reqUrl.pathname !== '/api/v1/asset-topology/assets') {
      await route.continue();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'edge-new-01',
            asset_type: 'NODE',
            lifecycle_state: 'ACTIVE',
            agent_id: null,
            current_placement: {
              rack_id: 'rck-e2e-001',
              u_position: 4,
            },
          },
        ],
        meta: { request_id: 'req_assets' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });

  await page.route('**/api/v1/asset-topology/racks*', async (route) => {
    const reqUrl = new URL(route.request().url());
    if (reqUrl.pathname !== '/api/v1/asset-topology/racks') {
      await route.continue();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [
          {
            id: 'rck-e2e-001',
            name: 'Rack-A01',
            u_capacity: 42,
            status: 'ACTIVE',
            location_label: 'C1·R1',
            current_location: {
              room_id: 'room-e2e-001',
              column: 1,
              row: 1,
              rotation: 0,
            },
          },
        ],
        meta: { request_id: 'req_racks' },
      }),
    });
  });

  await page.route('**/api/v1/fleet/invitations*', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              invitation_id: 'inv-pending-01',
              status: 'PENDING',
              expires_at: '2026-12-10T18:10:00Z',
              created_by: 'it-admin@example.test',
              node: {
                id: '550e8400-e29b-41d4-a716-446655440000',
                name: 'edge-new-01',
              },
            },
          ],
          meta: { request_id: 'req_inv_list' },
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }
    if (route.request().method() === 'DELETE') {
      await route.fulfill({ status: 204 });
      return;
    }
    invitationIdempotencyKey = route.request().headers()['idempotency-key'];
    capturedInvitationBody = JSON.parse(route.request().postData() ?? '{}');
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          invitation_id: 'inv-e2e-001',
          node_id: '550e8400-e29b-41d4-a716-446655440000',
          status: 'PENDING',
          invitation_token: 'tok_live_e2e_single_use_value',
          expires_at: '2026-12-10T18:10:00Z',
        },
      }),
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  await page.goto('/fleet');

  // 4-card summary checks from /agents/summary
  await expect(page.getByText('Active Nodes')).toBeVisible();
  await expect(page.getByText('Stale (24h): 1')).toBeVisible();
  await expect(page.getByText('89%')).toBeVisible();
  await expect(page.getByText('88%')).toBeVisible();
  await expect(page.getByText('PENDING INVITES')).toBeVisible();
  await expect(page.getByText('Failed & drift tracked')).toHaveCount(0);

  // Table rows from Layer 1 FleetAgent shape
  await expect(page.getByText('edge-lin-01')).toBeVisible();
  await expect(page.getByText('win-box-01')).toBeVisible();
  await expect(page.getByText('Auto (Policy: Linux-Web)')).toBeVisible();
  await expect(page.getByText('Pinned (Manual)')).toBeVisible();

  await page.getByLabel('Filter by connectivity').click();
  await page.getByRole('option', { name: 'Online', exact: true }).click();
  await expect
    .poll(() => seenAgentUrls.some((s) => s.includes('connectivity=ONLINE')))
    .toBe(true);

  await page.getByLabel('Search by host, IP, or node').fill('edge-lin-01');
  await expect
    .poll(() => seenAgentUrls.some((s) => s.includes('search=edge-lin-01')))
    .toBe(true);

  await page.getByRole('button', { name: 'Connectivity: Online' }).click();
  await page.getByRole('button', { name: 'Search: edge-lin-01' }).click();

  await page.getByRole('tab', { name: /Pending Invitations/ }).click();
  await expect(page.getByText('inv-pending-01')).toBeVisible();
  await page.getByRole('tab', { name: /Active Agents/ }).click();

  await page.getByLabel('Select agent edge-lin-01').check();
  await expect(page.getByText('1 agent selected for rollout')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Deploy Revision' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('edge-lin-02')).toBeVisible();
  await page.getByRole('button', { name: 'Previous', exact: true }).click();
  await expect(page.getByText('edge-lin-01')).toBeVisible();

  // Single-select Node picker -> Confirm -> Token Result + CLI + Cancel
  await page.getByRole('button', { name: 'Enroll Agent', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Enroll Agent')).toBeVisible();

  await dialog.getByRole('radio', { name: /edge-new-01/ }).click();
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await expect(dialog.getByText('Invitation Scope')).toBeVisible();
  await dialog.getByRole('button', { name: 'Generate Token' }).click();

  expect((invitationIdempotencyKey ?? '').length).toBeGreaterThanOrEqual(16);
  expect(capturedInvitationBody).toEqual({
    node_id: '550e8400-e29b-41d4-a716-446655440000',
  });
  await expect(
    dialog.getByLabel('Generated invitation token')
  ).toHaveValue('tok_live_e2e_single_use_value');
  await expect(
    dialog.getByText(/export AR_IMMS_FLEET_INVITATION_TOKEN=[\s\S]*sudo -E bash/)
  ).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'fleet.crt' })).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'ingress.crt' })).toBeVisible();

  await dialog.getByRole('tab', { name: 'Windows (PS)' }).click();
  await expect(
    dialog.getByText(/\$env:AR_IMMS_FLEET_INVITATION_TOKEN = [\s\S]*irm .* \| iex/)
  ).toBeVisible();

  await dialog.getByRole('tab', { name: 'Re-enroll (agentctl)' }).click();
  await expect(dialog.getByText('agentctl enroll', { exact: true })).toBeVisible();

  await dialog.getByRole('button', { name: 'Cancel token' }).click();
  await expect(dialog.getByText('CANCELLED')).toBeVisible();

  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(dialog).toHaveCount(0);

  await page.evaluate(() => document.documentElement.classList.add('light'));
  const hasOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );
  expect(hasOverflow).toBe(false);
  expect(fleetHttpErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or username').fill(identifier);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
}
