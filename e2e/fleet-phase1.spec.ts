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

test('Phase 1 sidebar sub-nav expansion, active highlighting, and live /fleet handling', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);

  const sidebar = page.locator('aside[aria-label="Primary sidebar"]');
  await expect(sidebar.getByRole('link', { name: 'Fleet' })).toBeVisible();

  // Click Fleet -> navigates to /fleet and expands 5 sub-nav items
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

  // Navigate to Configurations and ensure Inventory is not active
  await sidebar
    .getByRole('link', { name: 'Configurations', exact: true })
    .click();
  await page.waitForURL('**/fleet/configurations');

  await expect(
    sidebar.getByRole('link', { name: 'Configurations', exact: true })
  ).toHaveAttribute('aria-current', 'page');
  await expect(
    sidebar.getByRole('link', { name: 'Inventory', exact: true })
  ).not.toHaveAttribute('aria-current', 'page');

  // Return to Inventory and verify either live table or graceful 503 Retry state
  await sidebar.getByRole('link', { name: 'Inventory', exact: true }).click();
  await page.waitForURL('**/fleet');

  await expect(
    page.getByRole('heading', { name: 'Fleet Inventory' })
  ).toBeVisible();

  const retryBtn = page.getByRole('button', { name: 'Retry', exact: true });
  const emptyTitle = page.getByText('No enrolled agents found');
  const firstCheckbox = page.getByLabel('Select all visible agents');
  await expect(
    retryBtn.or(emptyTitle).or(firstCheckbox)
  ).toBeVisible({ timeout: 20_000 });

  if (await retryBtn.isVisible()) {
    await expect(
      page.getByText(/unavailable \(503\)|Unable to load Fleet/i)
    ).toBeVisible();
    await retryBtn.click();
  }

  const hasOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );
  expect(hasOverflow).toBe(false);
  expect(pageErrors).toEqual([]);
});

test('Phase 1 Fleet Inventory KPIs, filters, bulk bar, pagination, and Enroll Agent flow', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const fleetHttpErrors: string[] = [];
  page.on('console', (msg) => {
    const text = msg.text();
    if (msg.type() === 'error' && !text.includes('status of 404')) consoleErrors.push(text);
  });
  page.on('response', (res) => {
    const url = res.url();
    if (res.status() >= 400 && (url.includes('/api/v1/fleet') || url.includes('/_next/') || new URL(url).pathname.startsWith('/fleet'))) {
      fleetHttpErrors.push(`${res.status()} ${url}`);
    }
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  const seenAgentUrls: string[] = [];
  let invitationIdempotencyKey: string | undefined;
  let capturedInvitationBody: Record<string, unknown> | undefined;

  await page.route('**/api/v1/fleet/agents*', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.continue();
      return;
    }

    const url = new URL(route.request().url());
    seenAgentUrls.push(url.search);
    const cursor = url.searchParams.get('cursor');

    if (cursor === 'cursor-p2') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              agent_id: '33333333-3333-4333-8333-333333333333',
              node_id: '44444444-4444-4444-8444-444444444444',
              status: 'ACTIVE',
              connectivity: 'ONLINE',
              hostname: 'edge-lin-02',
              os: 'linux',
              env: 'prod',
              last_seen_at: '2026-12-10T01:00:00Z',
              enrolled_at: '2026-12-09T12:00:00Z',
            },
          ],
          meta: { request_id: 'req_p2' },
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [
          {
            agent_id: '11111111-1111-4111-8111-111111111111',
            node_id: 'aaaa1111-1111-4111-8111-111111111111',
            status: 'ACTIVE',
            connectivity: 'ONLINE',
            hostname: 'edge-lin-01',
            os: 'linux',
            env: 'prod',
            host_tags: { role: 'edge', rack: 'r01', zone: 'z1' },
            last_seen_at: '2026-12-10T01:05:00Z',
            enrolled_at: '2026-12-09T10:00:00Z',
          },
          {
            agent_id: '22222222-2222-4222-8222-222222222222',
            node_id: 'bbbb2222-2222-4222-8222-222222222222',
            status: 'REVOKED',
            connectivity: 'OFFLINE',
            hostname: 'win-box-01',
            os: 'windows',
            env: 'staging',
            host_tags: { role: 'db' },
            last_seen_at: '2026-12-09T20:00:00Z',
            enrolled_at: '2026-12-08T08:00:00Z',
          },
        ],
        meta: { request_id: 'req_p1' },
        pagination: { type: 'cursor', next_cursor: 'cursor-p2' },
      }),
    });
  });

  await page.route('**/api/v1/fleet/invitations', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.continue();
      return;
    }
    invitationIdempotencyKey = route.request().headers()['idempotency-key'];
    capturedInvitationBody = JSON.parse(
      route.request().postData() ?? '{}'
    ) as Record<string, unknown>;
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          invitation_id: 'inv-e2e-001',
          invitation_token: 'tok_live_e2e_single_use_value',
          node_id: '550e8400-e29b-41d4-a716-446655440000',
          expires_at: '2026-12-10T02:00:00Z',
        },
        meta: { request_id: 'req_inv1' },
      }),
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  await page.goto('/fleet');

  // KPI checks
  await expect(page.getByText('2 (1 active)')).toBeVisible();
  await expect(page.getByText('1 / 2 online')).toBeVisible();
  await expect(page.getByText('1 Linux · 1 Win')).toBeVisible();
  await expect(page.getByText('2 (prod, staging)')).toBeVisible();

  // Table rows + filter checks
  await expect(page.getByText('edge-lin-01')).toBeVisible();
  await expect(page.getByText('win-box-01')).toBeVisible();

  await page.getByRole('button', { name: 'Filter by connectivity' }).click();
  await page.getByRole('option', { name: 'Online', exact: true }).click();
  await expect
    .poll(() => seenAgentUrls.some((s) => s.includes('connectivity=ONLINE')))
    .toBe(true);

  await page.getByRole('button', { name: 'Filter by os' }).click();
  await page.getByRole('option', { name: 'Windows', exact: true }).click();
  await expect
    .poll(() => seenAgentUrls.some((s) => s.includes('os=windows')))
    .toBe(true);

  await page.getByRole('button', { name: 'Connectivity: Online', exact: false }).click();
  await page.getByRole('button', { name: 'OS: Windows', exact: false }).click();

  // Bulk select bar
  await page.getByLabel('Select agent edge-lin-01').check();
  await expect(page.getByText('1 agent selected for rollout')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Deploy Revision' })
  ).toBeVisible();

  // Cursor pagination Next / Previous
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('edge-lin-02')).toBeVisible();
  await expect(page.getByText('Page 2 · 1 item shown')).toBeVisible();

  await page.getByRole('button', { name: 'Previous', exact: true }).click();
  await expect(page.getByText('edge-lin-01')).toBeVisible();

  // Enroll Agent Modal flow
  await page.getByRole('button', { name: 'Enroll Agent', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Enroll Agent')).toBeVisible();

  await dialog.getByRole('button', { name: 'Enter Node UUID manually' }).click();
  await dialog.getByLabel(/Target Registered Node/i).fill('550e8400-e29b-41d4-a716-446655440000');
  await dialog.getByRole('button', { name: 'Generate Enrollment Token' }).click();

  expect(invitationIdempotencyKey).toBeTruthy();
  expect(capturedInvitationBody).toEqual({ node_id: '550e8400-e29b-41d4-a716-446655440000' });
  expect('ttl_seconds' in (capturedInvitationBody ?? {})).toBe(false);
  expect('agent_id' in (capturedInvitationBody ?? {})).toBe(false);
  await expect(dialog.getByLabel('Generated invitation token')).toHaveValue('tok_live_e2e_single_use_value');
  await expect(dialog.getByText(/sudo agentctl enroll --token/)).toBeVisible();

  await dialog.getByRole('tab', { name: 'Windows (PS)' }).click();
  await expect(dialog.getByText(/agentctl\.exe enroll --token/)).toBeVisible();

  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(dialog).toHaveCount(0);

  // Light theme check + no horizontal overflow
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
