import { expect, test, type Page } from '@playwright/test';
import {
  ADMIN_USER_ID,
  AGENT_1,
  mockFleetAuthAndUsers,
  POL_1,
  REV_A,
  setupAgentDiagnosticsMocks,
  setupPolicyMocks,
} from './helpers/fleet-phase5-mocks';

const ADMIN_IDENTIFIER = process.env.IAM_E2E_ADMIN_IDENTIFIER;
const ADMIN_PASSWORD = process.env.IAM_E2E_ADMIN_PASSWORD;

test.beforeEach(({}, testInfo) => {
  if (
    (!ADMIN_IDENTIFIER || !ADMIN_PASSWORD) &&
    testInfo.title.startsWith('Live BE:')
  ) {
    test.skip(
      true,
      'Set IAM_E2E_ADMIN_IDENTIFIER and IAM_E2E_ADMIN_PASSWORD to run live Fleet E2E tests.'
    );
  }
});

test('Live BE: 5-route Fleet sidebar navigation, live Audit & Policies, Dark/Light parity & 503 retry', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  const serverErrors: string[] = [];
  let injected503Budget = 0;
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 500 && res.url().includes('/api/v1/fleet')) {
      if (res.status() === 503 && injected503Budget > 0) {
        injected503Budget -= 1;
        return;
      }
      serverErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);

  const sidebar = page.locator('aside[aria-label="Primary sidebar"]');
  await sidebar.getByRole('link', { name: 'Fleet' }).click();
  await page.waitForURL('**/fleet');

  const routeChecks = [
    { label: 'Inventory', url: '**/fleet', heading: 'Fleet Inventory' },
    {
      label: 'Configurations',
      url: '**/fleet/configurations',
      heading: 'Configuration Library',
    },
    {
      label: 'Deployments',
      url: '**/fleet/deployments',
      heading: 'Bulk Deployments',
    },
    { label: 'Policies', url: '**/fleet/policies', heading: 'Fleet Policies' },
    { label: 'Audit Log', url: '**/fleet/audit', heading: 'Fleet Audit Log' },
  ] as const;

  for (const item of routeChecks) {
    await sidebar.getByRole('link', { name: item.label, exact: true }).click();
    await page.waitForURL(item.url);
    await expect(
      page.getByRole('heading', { name: item.heading })
    ).toBeVisible({ timeout: 20_000 });

    const darkOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(darkOverflow).toBe(false);
  }

  // Live Audit inspection + filter + 503 retry
  const rows = page.locator('tbody tr');
  if ((await rows.count()) > 0) {
    await rows.first().click();
    const drawer = page.getByRole('dialog');
    await expect(drawer.getByText('Event Metadata')).toBeVisible();
    await expect(drawer.getByText('Redacted JSON Payload')).toBeVisible();
    await drawer.getByLabel('Close audit detail drawer').click();
  }

  const filteredAuditPromise = page.waitForResponse(
    (res) =>
      res.url().includes('/api/v1/fleet/audit-events') &&
      res.url().includes('action=fleet.revision.created')
  );
  await page
    .getByLabel('Filter by action')
    .fill('fleet.revision.created');
  await expect(page.getByText('Action: fleet.revision.created')).toBeVisible();
  expect((await filteredAuditPromise).status()).toBe(200);

  let failOnce = true;
  await page.route(/\/api\/v1\/fleet\/audit-events(?:\?.*)?$/, async (route) => {
    if (route.request().method() === 'GET' && failOnce) {
      failOnce = false;
      injected503Budget += 1;
      await route.fulfill({
        status: 503,
        contentType: 'application/problem+json',
        body: JSON.stringify({
          type: 'https://errors.ar-imms.local/fleet-unavailable',
          title: 'Service Unavailable',
          status: 503,
          detail: 'Fleet upstream unavailable',
          code: 'FLEET_UNAVAILABLE',
        }),
      });
      return;
    }
    await route.continue();
  });

  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(
    page.getByText('Fleet upstream service unavailable (503)')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(
    page.getByText('Fleet upstream service unavailable (503)')
  ).toHaveCount(0);

  await page.evaluate(() => document.documentElement.classList.add('light'));
  const lightOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );
  expect(lightOverflow).toBe(false);
  expect(serverErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('Phase 5 Policies contract: Full-width list + 45% Drawer, Conflict Banner, Release Override, Create/Edit/Delete & RBAC', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  let readOnly = false;
  let releasedAgent = '';
  let patchedBody: Record<string, unknown> = {};
  let createdBody: Record<string, unknown> = {};
  let deletedId = '';

  await mockFleetAuthAndUsers(page, () => readOnly);
  await setupPolicyMocks(page, {
    onReleaseLock: (id) => {
      releasedAgent = id;
    },
    onPatchPolicy: (_id, body) => {
      patchedBody = body;
    },
    onCreatePolicy: (body) => {
      createdBody = body;
    },
    onDeletePolicy: (id) => {
      deletedId = id;
    },
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, 'mock-admin@example.test', 'MockPassword!123');
  await page.goto('/fleet/policies');

  await expect(
    page.getByRole('heading', { name: 'Fleet Policies' })
  ).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('Policy Precedence Override:')).toBeVisible();
  await page.getByRole('button', { name: 'Isolate Overridden' }).click();
  await page.getByRole('button', { name: 'Show All Policies' }).click();

  // Inspect first policy -> 45% Drawer opens -> no Refresh button -> Overridden + Release Override
  await page.getByText('prod-linux-metrics').click();
  const policyDrawer = page.getByRole('dialog', { name: 'prod-linux-metrics' });
  await expect(policyDrawer).toBeVisible();
  await expect(policyDrawer.getByLabel('Refresh policy inspector')).toHaveCount(0);
  await expect(policyDrawer.getByText('linux-debug-override')).toBeVisible({
    timeout: 15_000,
  });
  await policyDrawer.getByRole('tab', { name: /Manual Locks \(1\)/ }).click();
  await policyDrawer.getByRole('button', { name: 'Release Override' }).click();
  await page
    .getByRole('dialog', { name: 'Release Manual Ownership Lock?' })
    .getByRole('button', { name: 'Release Override' })
    .click();
  expect(releasedAgent).not.toBe('');
  await policyDrawer.getByLabel('Close policy detail panel').click();
  await expect(policyDrawer).toHaveCount(0);

  // Inline Switch toggle
  await page.getByRole('switch', { name: 'Toggle policy prod-linux-metrics' }).click();
  expect(patchedBody).toEqual({ enabled: false });

  // Create Policy 2-col modal with conflict preview + enabled Save
  await page.getByRole('button', { name: 'Create Policy' }).click();
  const modal = page.getByRole('dialog', { name: 'Create Policy' });
  await modal.getByLabel('Policy Name').fill('e2e-linux-prod-policy');
  await modal.getByRole('button', { name: '+env' }).click();
  await modal.getByLabel('Selector value 2').fill('prod');
  await expect(modal.getByText(/Selector overlap with/)).toBeVisible({
    timeout: 15_000,
  });
  await modal.getByText('Prod metrics').click();
  const saveBtn = modal.getByRole('button', { name: 'Create Policy' });
  await expect(saveBtn).toBeEnabled();
  await saveBtn.click();
  expect(createdBody).toEqual({
    name: 'e2e-linux-prod-policy',
    selector: { os: 'linux', env: 'prod' },
    desired_revision_id: REV_A,
    enabled: true,
  });
  await page.getByLabel('Close policy detail panel').click();

  // Edit & Delete Policy
  await page.getByRole('button', { name: 'Edit policy prod-linux-metrics' }).click();
  const editModal = page.getByRole('dialog', {
    name: /Edit Policy/,
  });
  await editModal.getByLabel('Policy Name').fill('prod-linux-metrics-v2');
  await editModal.getByRole('button', { name: 'Save Changes' }).click();
  expect(patchedBody.name).toBe('prod-linux-metrics-v2');
  await page.getByLabel('Close policy detail panel').click();

  await page
    .getByRole('button', { name: 'Delete policy prod-linux-metrics-v2' })
    .click();
  await page
    .getByRole('dialog', { name: 'Delete Policy?' })
    .getByRole('button', { name: 'Delete Policy' })
    .click();
  expect(deletedId).toBe(POL_1);

  // RBAC read-only gating
  readOnly = true;
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Create Policy' })
  ).toHaveCount(0);
  await expect(
    page.getByRole('switch', { name: /Toggle policy/ }).first()
  ).toBeDisabled();
  expect(pageErrors).toEqual([]);
});

test('Phase 5 Audit Log contract: 6 BE filters, cursor pagination, invalid cursor & Detail Drawer', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  const seenAuditUrls: string[] = [];
  let forceInvalidCursor = false;

  await mockFleetAuthAndUsers(page, () => false);
  await page.route(/\/api\/v1\/fleet\/audit-events/, async (route) => {
    const reqUrl = new URL(route.request().url());
    seenAuditUrls.push(reqUrl.search);

    if (forceInvalidCursor && reqUrl.searchParams.get('cursor') === 'cur-p2') {
      forceInvalidCursor = false;
      await route.fulfill({
        status: 400,
        contentType: 'application/problem+json',
        body: JSON.stringify({
          type: 'https://errors.ar-imms.local/invalid-cursor',
          title: 'Bad Request',
          status: 400,
          detail: 'Invalid audit cursor',
          code: 'INVALID_AUDIT_CURSOR',
        }),
      });
      return;
    }

    const isPage2 = reqUrl.searchParams.get('cursor') === 'cur-p2';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [
          {
            event_id: isPage2 ? 'evt-p2' : 'evt-p1',
            event_type: 'audit.fact',
            event_schema_version: 2,
            occurred_at: '2026-12-11T10:00:00Z',
            recorded_at: '2026-12-11T10:00:02Z',
            actor: { type: 'user', id: ADMIN_USER_ID },
            action: isPage2
              ? 'fleet.deployment.created'
              : 'fleet.revision.created',
            resource: { type: 'fleet.revision', id: REV_A },
            changes: [
              { field: 'revision_id', after: REV_A },
              { field: 'source', before: 'COMPOSER', after: 'RAW_YAML' },
            ],
            context: {
              request_id: 'req-audit-01',
              trace_id: 'abcdef1234567890abcdef1234567890',
            },
          },
        ],
        meta: { request_id: 'req-audit-list' },
        pagination: {
          type: 'cursor',
          next_cursor: isPage2 ? null : 'cur-p2',
        },
      }),
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, 'mock-admin@example.test', 'MockPassword!123');
  await page.goto('/fleet/audit');

  await expect(
    page.getByRole('heading', { name: 'Fleet Audit Log' })
  ).toBeVisible();

  // Exercise all 6 BE filters + limit
  await page.getByRole('button', { name: 'Action Presets' }).click();
  await page
    .getByRole('option', { name: 'fleet.revision.created', exact: true })
    .click();

  await page.getByLabel('Filter by agent').click();
  await page.getByLabel('Filter by Agent ID (UUID)').fill(AGENT_1);

  await page.getByLabel('Filter by actor').click();
  await page.getByLabel('Filter by Actor ID').fill(ADMIN_USER_ID);

  await page.getByLabel('Filter by revision').click();
  await page.getByLabel('Filter by Revision ID (UUID)').fill(REV_A);

  await page.getByLabel('Filter by time range').click();
  await page.getByRole('button', { name: 'Last 24h' }).click();

  await page.getByLabel('Rows per page').selectOption('50');

  await expect
    .poll(() =>
      seenAuditUrls.some(
        (qs) =>
          qs.includes('action=fleet.revision.created') &&
          qs.includes(`agent_id=${AGENT_1}`) &&
          qs.includes(`actor_id=${ADMIN_USER_ID}`) &&
          qs.includes(`revision_id=${REV_A}`) &&
          qs.includes('from=') &&
          qs.includes('to=') &&
          qs.includes('limit=50')
      )
    )
    .toBe(true);

  await page.getByRole('button', { name: 'Clear all' }).click();

  // Detail Drawer check
  await page.locator('tbody tr').first().click();
  const drawer = page.getByRole('dialog');
  await expect(drawer.getByText('Recorded Changes')).toBeVisible();
  await expect(drawer.getByText('req-audit-01', { exact: true })).toBeVisible();
  await expect(drawer.getByText(/COMPOSER/).first()).toBeVisible();
  await drawer.getByLabel('Close audit detail drawer').click();

  // Invalid cursor recovery
  forceInvalidCursor = true;
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText(/INVALID_AUDIT_CURSOR/)).toBeVisible();
  await page.getByRole('button', { name: 'Reset to First Page' }).click();
  await expect(page.getByText('fleet.revision.created').first()).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('Agent Diagnostics & Activity tab: 200 OK full diagnostics, 409 conflict notice, activity expand & Audit deep-link', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  let conflictMode = false;
  const seenDiagUrls: string[] = [];
  const seenAgentAuditUrls: string[] = [];

  await mockFleetAuthAndUsers(page, () => false);
  await setupAgentDiagnosticsMocks(page, {
    isConflictMode: () => conflictMode,
    onDiagnosticsRequest: (url) => seenDiagUrls.push(url),
    onAuditRequest: (url) => seenAgentAuditUrls.push(url),
  });
  await page.route(/\/api\/v1\/fleet\/audit-events/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [],
        meta: { request_id: 'req-global-audit' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, 'mock-admin@example.test', 'MockPassword!123');
  await page.goto('/fleet');

  await page.getByText('linux-diag-01').click();
  const drawer = page.getByRole('dialog', { name: 'linux-diag-01' });
  await drawer.getByRole('tab', { name: 'Diagnostics & Activity' }).click();

  await expect(drawer.getByText('1/2')).toBeVisible();
  await expect(drawer.getByText('Truncated')).toBeVisible();
  await expect(
    drawer.getByText('permission denied reading /proc/stat').first()
  ).toBeVisible();

  await drawer.getByRole('button', { name: 'Unhealthy (1)' }).click();
  await expect(drawer.getByText('host_metrics').first()).toBeVisible();
  await drawer.getByRole('button', { name: 'Error', exact: true }).click();
  await expect(drawer.getByText('Showing 1 / 2 lines')).toBeVisible();

  await drawer.getByLabel('Diagnostics timeout').selectOption('10000');
  await expect
    .poll(() => seenDiagUrls.some((u) => u.includes('timeout_ms=10000')))
    .toBe(true);

  // Activity inline expand + Action preset + Time range
  await drawer.getByRole('button', { name: 'Presets' }).click();
  await drawer
    .getByRole('option', { name: 'fleet.assignment.updated', exact: true })
    .click();
  await drawer.getByLabel('Filter by time range').click();
  await drawer.getByRole('button', { name: 'Last 24h' }).click();
  await expect
    .poll(() =>
      seenAgentAuditUrls.some(
        (u) =>
          u.includes('action=fleet.assignment.updated') && u.includes('from=')
      )
    )
    .toBe(true);

  await drawer
    .getByRole('button', { name: /fleet\.assignment\.updated.*1 change/ })
    .click();
  await expect(drawer.getByText('req-agent-audit-01', { exact: true })).toBeVisible();
  await expect(drawer.getByText(/rev-old/).first()).toBeVisible();

  // 409 FLEET_CONFLICT degraded diagnostics handling
  conflictMode = true;
  await drawer.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(
    drawer.getByText('agent does not support snapshot custom capability')
  ).toBeVisible();
  await expect(drawer.getByText('No error logs recorded.')).toHaveCount(0);

  // Deep-link Open in Audit Log -> /fleet/audit?agent_id=...
  await drawer.getByRole('link', { name: 'Open in Audit Log' }).click();
  await page.waitForURL(`**/fleet/audit?agent_id=${AGENT_1}`);
  await expect(page.getByText(`Agent ID: ${AGENT_1}`)).toBeVisible();
  expect(pageErrors).toEqual([]);
});

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or username').fill(identifier);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
}
