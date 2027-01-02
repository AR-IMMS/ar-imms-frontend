import { expect, test, type Page } from '@playwright/test';

const ADMIN_IDENTIFIER = process.env.IAM_E2E_ADMIN_IDENTIFIER;
const ADMIN_PASSWORD = process.env.IAM_E2E_ADMIN_PASSWORD;

const REV_ID = 'rev44444-4444-4444-8444-444444444444';
const DEP_ID = 'dep44444-4444-4444-8444-444444444444';
const AGENT_OK = '11111111-1111-4111-8111-111111111111';
const AGENT_MANUAL = '22222222-2222-4222-8222-222222222222';
const AGENT_INCOMPAT = '33333333-3333-4333-8333-333333333333';
const ADMIN_USER_ID = '00000000-0000-4000-8000-000000000001';

test.beforeEach(({}, testInfo) => {
  if (
    (!ADMIN_IDENTIFIER || !ADMIN_PASSWORD) &&
    testInfo.title.startsWith('Phase 4 live BE')
  ) {
    test.skip(
      true,
      'Set IAM_E2E_ADMIN_IDENTIFIER and IAM_E2E_ADMIN_PASSWORD to run live Fleet Phase 4 E2E tests.'
    );
  }
});

test('Phase 4 live BE: /fleet/deployments list, status filter, Dark/Light parity & 503 retry', async ({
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
  await signIn(
    page,
    ADMIN_IDENTIFIER || 'mock-admin@example.test',
    ADMIN_PASSWORD || 'MockPassword!123'
  );

  const liveResPromise = page.waitForResponse(
    (res) =>
      res.url().includes('/api/v1/fleet/deployments') &&
      res.request().method() === 'GET'
  );
  await page.goto('/fleet/deployments');
  const liveRes = await liveResPromise;
  expect(liveRes.status()).toBe(200);

  await expect(
    page.getByRole('heading', { name: 'Bulk Deployments' })
  ).toBeVisible();
  await expect(page.getByLabel('Search deployments')).toBeVisible();

  await page.getByLabel('Filter by status').click();
  await page.getByRole('option', { name: 'Completed', exact: true }).click();
  await page.getByRole('button', { name: 'Status: Completed' }).click();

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

  let failOnce = true;
  await page.route(/\/api\/v1\/fleet\/deployments(?:\?.*)?$/, async (route) => {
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
          detail: 'Fleet service temporarily unavailable',
          code: 'FLEET_UNAVAILABLE',
        }),
      });
      return;
    }
    await route.continue();
  });

  await page.getByLabel('Filter by status').click();
  await page.getByRole('option', { name: 'In Progress', exact: true }).click();
  await expect(
    page.getByText('Fleet upstream service unavailable (503)')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(
    page.getByText('Fleet upstream service unavailable (503)')
  ).toHaveCount(0);

  expect(darkOverflow).toBe(false);
  expect(lightOverflow).toBe(false);
  expect(serverErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('Phase 4 contract 9cb4565: Hand-offs, 4-Step Wizard, Detail Polling, Rollback & RBAC', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  let createdDeployment = false;
  let detailPollCount = 0;
  let readOnlyMode = false;
  let capturedDeployKey = '';
  let capturedDeployBody: Record<string, unknown> = {};
  let capturedRollbackKey = '';
  let capturedRollbackBody = '';

  await setupContractMocks(page, {
    getCreated: () => createdDeployment,
    setCreated: () => {
      createdDeployment = true;
    },
    nextDetailPoll: () => {
      detailPollCount += 1;
      return detailPollCount;
    },
    isReadOnly: () => readOnlyMode,
    onDeployRequest: (key, body) => {
      capturedDeployKey = key;
      capturedDeployBody = body;
    },
    onRollbackRequest: (key, body) => {
      capturedRollbackKey = key;
      capturedRollbackBody = body;
    },
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(
    page,
    ADMIN_IDENTIFIER || 'mock-admin@example.test',
    ADMIN_PASSWORD || 'MockPassword!123'
  );

  // 1. Hand-off from Inventory
  await page.goto('/fleet');
  await page.getByLabel('Select agent node-ok-01').check();
  await page.getByLabel('Select agent node-manual-02').check();
  await page.getByRole('link', { name: 'Deploy Revision' }).click();
  await page.waitForURL('**/fleet/deployments');

  const wizard = page.getByRole('dialog', { name: 'New Bulk Deployment' });
  await expect(wizard).toBeVisible();
  await wizard.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByText('2 agents queued')).toBeVisible();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();

  // 2. Bulk Deploy wizard directly inside RevisionDetailPanel + Hand-off from Configuration Library -> opens Step 2 directly
  await page.goto('/fleet/configurations');
  await page.getByText('Phase 4 test revision').click();
  const revDrawer = page.getByRole('dialog', {
    name: `Revision ${REV_ID.slice(0, 8)}`,
  });
  await expect(revDrawer).toBeVisible();
  await revDrawer.getByRole('button', { name: 'Bulk Deploy' }).click();
  await expect(wizard).toBeVisible();
  await expect(wizard.getByLabel('Select target node-ok-01')).toBeVisible();
  await expect(page).toHaveURL(/\/fleet\/configurations$/);
  await wizard.getByRole('button', { name: 'Cancel' }).click();
  await expect(wizard).toHaveCount(0);
  await revDrawer.getByLabel('Close revision detail panel').click();

  await page
    .getByRole('button', { name: 'Deploy to multiple agents' })
    .first()
    .click();
  await page.waitForURL('**/fleet/deployments');
  await expect(wizard).toBeVisible();
  await expect(wizard.getByLabel('Select target node-ok-01')).toBeVisible();

  await wizard.getByLabel('Select target node-ok-01').check();
  await wizard.getByLabel('Select target node-manual-02').check();
  await wizard.getByLabel('Select target node-incompat-03').check();
  await wizard.getByRole('button', { name: 'Next' }).click();

  // 3. Step 3 Pre-Flight checks & Force Override
  await expect(
    wizard.getByText('Incompatible · 1 missing')
  ).toBeVisible({ timeout: 20_000 });
  await expect(
    wizard.getByText('Force Override MANUAL Locks (1 agent)')
  ).toBeVisible();
  await wizard.getByLabel(/Force Override MANUAL Locks/).check();
  await wizard.getByRole('button', { name: 'Next' }).click();

  // 4. Step 4 Typed Confirm -> Start Deployment
  const startBtn = wizard.getByRole('button', { name: 'Start Deployment' });
  await expect(startBtn).toBeDisabled();
  await wizard.getByLabel(/Type OVERRIDE to confirm/).fill('OVERRIDE');
  await expect(startBtn).toBeEnabled();
  await startBtn.click();

  expect(capturedDeployKey.length).toBeGreaterThanOrEqual(16);
  expect(capturedDeployBody).toEqual({
    revision_id: REV_ID,
    target_agent_ids: [AGENT_OK, AGENT_MANUAL],
    force_override: true,
  });

  // 5. Detail Panel live polling -> Rollback -> Re-deploy Failed
  const drawer = page.getByRole('dialog', {
    name: `Deployment ${DEP_ID.slice(0, 8)}`,
  });
  await expect(drawer).toBeVisible();
  await expect(
    drawer.getByText('COMPLETED WITH FAILURES')
  ).toBeVisible({ timeout: 15_000 });
  await expect(drawer.getByText('Manual lock')).toBeVisible();
  await expect(drawer.getByText('apply timeout on collector')).toBeVisible();

  await drawer.getByRole('button', { name: /^Dispatched \(1\)/ }).click();
  await drawer.getByRole('button', { name: 'Rollback' }).first().click();
  const confirmDialog = page.getByRole('dialog', {
    name: 'Roll Back Target Agent?',
  });
  await confirmDialog.getByRole('button', { name: 'Confirm Rollback' }).click();
  expect(capturedRollbackKey.length).toBeGreaterThanOrEqual(16);
  expect(capturedRollbackBody).toBe('{}');

  await drawer.getByRole('button', { name: /Re-deploy Failed \(1\)/ }).click();
  await expect(wizard).toBeVisible();
  await wizard.getByRole('button', { name: 'Cancel' }).click();

  // 5a. Open agent in Fleet Inventory keeps AgentDetailPanel open and clears stale deployment drawer
  await drawer.getByRole('button', { name: 'All (2)' }).click();
  await drawer.getByLabel(`Inspect agent ${AGENT_OK}`).click();
  await page.waitForURL('**/fleet');
  const agentDrawer = page.getByRole('dialog', { name: 'node-ok-01' });
  await expect(agentDrawer).toBeVisible();
  await agentDrawer.getByLabel('Close agent detail panel').click();
  await page.getByRole('link', { name: 'Deployments' }).click();
  await page.waitForURL('**/fleet/deployments');
  await expect(drawer).toHaveCount(0);
  await expect(page.getByText('COMPLETED WITH FAILURES').first()).toBeVisible();

  // 5b. Status filter + 503 FLEET_UNAVAILABLE retry recovery
  let failOnce = true;
  await page.route(/\/api\/v1\/fleet\/deployments(?:\?.*)?$/, async (route) => {
    if (route.request().method() === 'GET' && failOnce) {
      failOnce = false;
      await route.fulfill({
        status: 503,
        contentType: 'application/problem+json',
        body: JSON.stringify({
          type: 'https://errors.ar-imms.local/fleet-unavailable',
          title: 'Service Unavailable',
          status: 503,
          detail: 'Fleet service temporarily unavailable',
          code: 'FLEET_UNAVAILABLE',
        }),
      });
      return;
    }
    await route.fallback();
  });
  await page.getByLabel('Filter by status').click();
  await page.getByRole('option', { name: 'Completed with Failures', exact: true }).click();
  await expect(
    page.getByText('Fleet upstream service unavailable (503)')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByText('COMPLETED WITH FAILURES').first()).toBeVisible();
  await page.getByRole('button', { name: 'Status: Completed with Failures' }).click();

  // 6. RBAC read-only gating (fleet:read without fleet:rollout:execute)
  readOnlyMode = true;
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Bulk Deployments' })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'New Deployment' })
  ).toHaveCount(0);
  await page.locator('tbody tr').first().click();
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'Rollback' })).toHaveCount(0);
  await expect(
    drawer.getByRole('button', { name: /Re-deploy Failed/ })
  ).toHaveCount(0);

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
  expect(pageErrors).toEqual([]);
});

async function setupContractMocks(
  page: Page,
  ctrl: {
    getCreated: () => boolean;
    setCreated: () => void;
    nextDetailPoll: () => number;
    isReadOnly: () => boolean;
    onDeployRequest: (_key: string, _body: Record<string, unknown>) => void;
    onRollbackRequest: (_key: string, _body: string) => void;
  }
) {
  await page.route('**/api/v1/auth/login', async (route) => {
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
        meta: { request_id: 'mock-login' },
      }),
    });
  });

  await page.route('**/api/v1/auth/refresh', async (route) => {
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
        },
        meta: { request_id: 'mock-refresh' },
      }),
    });
  });

  await page.route('**/api/v1/auth/me/presence/heartbeat', async (route) => {
    await route.fulfill({ status: 204 });
  });

  await page.route('**/api/v1/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          user_id: ADMIN_USER_ID,
          username: 'it-admin',
          email: 'it-admin@example.test',
          display_name: 'IT Admin',
          role: ctrl.isReadOnly() ? 'OPERATOR' : 'IT_ADMIN',
          additional_permissions: [],
          effective_permissions: ctrl.isReadOnly()
            ? ['fleet:read']
            : [
                'fleet:read',
                'fleet:config:write',
                'fleet:rollout:execute',
                'fleet:ops:execute',
                'fleet:policy:write',
                'user:read',
                'asset:read',
              ],
          status: 'ACTIVE',
          must_change_password: false,
          presence_status: 'ONLINE',
          presence_preference: 'AUTOMATIC',
        },
        meta: { request_id: 'mock-me' },
      }),
    });
  });

  await page.route(/\/api\/v1\/asset-topology\/assets/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [],
        meta: { request_id: 'mock-assets' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });

  await page.route(`**/api/v1/users/${ADMIN_USER_ID}`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          id: ADMIN_USER_ID,
          username: 'it-admin',
          email: 'it-admin@example.test',
          role: 'IT_ADMIN',
          status: 'ACTIVE',
        },
        meta: { request_id: 'req-user' },
      }),
    });
  });

  await page.route(/\/api\/v1\/fleet\/revisions/, async (route) => {
    const rev = {
      revision_id: REV_ID,
      sha256: 'abc1234567890fedcba9876543210',
      raw_yaml: 'receivers:\n  host_metrics: {}\n',
      required_components: [{ kind: 'receiver', type: 'host_metrics' }],
      source: 'RAW_YAML',
      status: 'VALIDATED',
      description: 'Phase 4 test revision',
      created_by: ADMIN_USER_ID,
      created_at: '2026-12-11T08:00:00Z',
    };
    const isDetail = route.request().url().includes(REV_ID);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        isDetail
          ? { data: rev, meta: { request_id: 'req-rev' } }
          : {
              data: [rev],
              meta: { request_id: 'req-revs' },
              pagination: { type: 'cursor', next_cursor: null },
            }
      ),
    });
  });

  await page.route(/\/api\/v1\/fleet\/agents/, async (route) => {
    const url = new URL(route.request().url());
    const p = url.pathname;
    if (p === '/api/v1/fleet/agents/summary') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            generated_at: '2026-12-11T09:00:00Z',
            lifecycle: {
              total_agents: 3,
              active_nodes: 3,
              recently_enrolled_24h: 3,
              by_trust_status: { ACTIVE: 3, REVOKED: 0 },
            },
            connectivity: {
              by_status: { ONLINE: 2, OFFLINE: 1 },
              online_rate: 0.67,
              stale_24h: 0,
            },
            configuration: {
              by_state: {
                CONVERGED: 2,
                PENDING: 0,
                ERROR: 1,
                UNASSIGNED: 0,
              },
            },
          },
          meta: { request_id: 'req-sum' },
        }),
      });
      return;
    }
    if (p.endsWith('/compatibility-check')) {
      const incompat = p.includes(AGENT_INCOMPAT);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            compatible: !incompat,
            reason: incompat ? 'Missing host_metrics receiver' : 'Compatible',
            missing: incompat
              ? [{ kind: 'receiver', type: 'host_metrics' }]
              : [],
          },
          meta: { request_id: 'req-compat' },
        }),
      });
      return;
    }
    if (p.endsWith('/runtime')) {
      const isManual = p.includes(AGENT_MANUAL);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: isManual ? AGENT_MANUAL : AGENT_OK,
            live: !isManual,
            os: isManual ? 'windows' : 'linux',
            env: isManual ? 'staging' : 'prod',
            host_tags: {},
            advertised_capabilities: [],
            available_components: { complete: true, items: [] },
          },
          meta: { request_id: 'req-rt' },
        }),
      });
      return;
    }
    if (p.endsWith('/assignment')) {
      const isManual = p.includes(AGENT_MANUAL);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: isManual ? AGENT_MANUAL : AGENT_OK,
            managed_by: isManual ? 'MANUAL' : 'POLICY',
            desired_revision_id: 'oldrev00-0000-4000-8000-000000000000',
            desired_hash: 'oldhash1234',
            state: 'CONVERGED',
          },
          meta: { request_id: 'req-assign' },
        }),
      });
      return;
    }
    if (p.endsWith('/audit-events')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [],
          meta: { request_id: 'req-agent-audit' },
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_OK}`) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: AGENT_OK,
            trust_status: 'ACTIVE',
            node: { id: 'node-01', name: 'node-ok-01' },
            asset_association: {
              asset_association_id: 'fleet:a1',
              association_status: 'ACTIVE',
            },
          },
          meta: { request_id: 'req-agent-detail' },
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
            agent_id: AGENT_OK,
            trust_status: 'ACTIVE',
            node: { id: 'node-01', name: 'node-ok-01' },
            asset_association: {
              asset_association_id: 'fleet:a1',
              association_status: 'ACTIVE',
            },
          },
          {
            agent_id: AGENT_MANUAL,
            trust_status: 'ACTIVE',
            node: { id: 'node-02', name: 'node-manual-02' },
            asset_association: {
              asset_association_id: 'fleet:a2',
              association_status: 'ACTIVE',
            },
          },
          {
            agent_id: AGENT_INCOMPAT,
            trust_status: 'ACTIVE',
            node: { id: 'node-03', name: 'node-incompat-03' },
            asset_association: {
              asset_association_id: 'fleet:a3',
              association_status: 'ACTIVE',
            },
          },
        ],
        meta: { request_id: 'req-agents' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });

  await page.route(/\/api\/v1\/fleet\/deployments/, async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;

    if (p.endsWith('/rollback') && req.method() === 'POST') {
      ctrl.onRollbackRequest(
        req.headers()['idempotency-key'] ?? '',
        req.postData() ?? ''
      );
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            deployment_id: DEP_ID,
            agent_id: AGENT_OK,
            target_state: 'IN_PROGRESS',
          },
          meta: { request_id: 'req-rb' },
        }),
      });
      return;
    }

    if (p === '/api/v1/fleet/deployments' && req.method() === 'POST') {
      ctrl.setCreated();
      ctrl.onDeployRequest(
        req.headers()['idempotency-key'] ?? '',
        JSON.parse(req.postData() ?? '{}') as Record<string, unknown>
      );
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            deployment_id: DEP_ID,
            revision_id: REV_ID,
            revision_hash: 'abc1234567890fedcba',
            force_override: true,
            total_targets: 2,
            status: 'IN_PROGRESS',
            summary: {
              total: 2,
              queued: 2,
              dispatched: 0,
              skipped: 0,
              pending: 2,
              converged: 0,
              error: 0,
            },
            created_by: ADMIN_USER_ID,
            created_at: '2026-12-11T09:10:00Z',
            updated_at: '2026-12-11T09:10:00Z',
          },
          meta: { request_id: 'req-dep-create' },
        }),
      });
      return;
    }

    if (p === `/api/v1/fleet/deployments/${DEP_ID}`) {
      const poll = ctrl.nextDetailPoll();
      const done = poll >= 2;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            deployment_id: DEP_ID,
            revision_id: REV_ID,
            revision_hash: 'abc1234567890fedcba',
            force_override: true,
            status: done ? 'COMPLETED_WITH_FAILURES' : 'IN_PROGRESS',
            summary: done
              ? {
                  total: 2,
                  queued: 0,
                  dispatched: 1,
                  skipped: 1,
                  pending: 0,
                  converged: 0,
                  error: 1,
                }
              : {
                  total: 2,
                  queued: 2,
                  dispatched: 0,
                  skipped: 0,
                  pending: 2,
                  converged: 0,
                  error: 0,
                },
            targets: [
              {
                agent_id: AGENT_OK,
                managed_by: 'MANUAL',
                state: done ? 'DISPATCHED' : 'QUEUED',
                assignment_state: done ? 'ERROR' : 'PENDING',
                previous_revision_id: 'prev1111-1111-4111-8111-111111111111',
                last_error: done ? 'apply timeout on collector' : undefined,
                updated_at: '2026-12-11T09:11:00Z',
              },
              {
                agent_id: AGENT_MANUAL,
                managed_by: 'MANUAL',
                state: done ? 'SKIPPED' : 'QUEUED',
                skip_reason: done ? 'OWNED_BY_MANUAL' : undefined,
                updated_at: '2026-12-11T09:11:00Z',
              },
            ],
            created_by: ADMIN_USER_ID,
            created_at: '2026-12-11T09:10:00Z',
            updated_at: '2026-12-11T09:11:00Z',
          },
          meta: { request_id: 'req-dep-detail' },
        }),
      });
      return;
    }

    const listData = ctrl.getCreated()
      ? [
          {
            deployment_id: DEP_ID,
            revision_id: REV_ID,
            revision_hash: 'abc1234567890fedcba',
            force_override: true,
            total_targets: 2,
            status: 'COMPLETED_WITH_FAILURES',
            summary: {
              total: 2,
              queued: 0,
              dispatched: 1,
              skipped: 1,
              pending: 0,
              converged: 0,
              error: 1,
            },
            created_by: ADMIN_USER_ID,
            created_at: '2026-12-11T09:10:00Z',
            updated_at: '2026-12-11T09:11:00Z',
          },
        ]
      : [];

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: listData,
        meta: { request_id: 'req-dep-list' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });
}

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or username').fill(identifier);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
}
