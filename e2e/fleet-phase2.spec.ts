import { expect, test, type Page } from '@playwright/test';

const ADMIN_IDENTIFIER = process.env.IAM_E2E_ADMIN_IDENTIFIER;
const ADMIN_PASSWORD = process.env.IAM_E2E_ADMIN_PASSWORD;

const AGENT_ID = '11111111-1111-4111-8111-111111111111';
const NODE_ID = 'aaaa1111-1111-4111-8111-111111111111';
const REV_1 = 'rev11111-1111-4111-8111-111111111111';
const REV_2 = 'rev22222-2222-4222-8222-222222222222';
const REV_3 = 'rev33333-3333-4333-8333-333333333333';
const ASSOC_ID = 'fleet:assoc-e2e-01';
const ADMIN_USER_ID = '00000000-0000-4000-8000-000000000001';

test.beforeEach(() => {
  if (!ADMIN_IDENTIFIER || !ADMIN_PASSWORD) {
    test.skip(
      true,
      'Set IAM_E2E_ADMIN_IDENTIFIER and IAM_E2E_ADMIN_PASSWORD to run Fleet Phase 2 E2E tests.'
    );
  }
});

test('Phase 2 contract 9cb4565: Agent Detail 45%, Runtime, Compatibility, Assign/Rollback/Lock, Preview, Diagnostics & Operations', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    const text = msg.text();
    if (msg.type() === 'error' && !text.includes('status of 404')) {
      consoleErrors.push(text);
    }
  });

  let assignmentState = {
    agent_id: AGENT_ID,
    enrollment_id: 'enr-001',
    managed_by: 'POLICY',
    owner_id: 'pol-default',
    desired_revision_id: REV_1,
    desired_hash: 'sha256_rev1_abcdef',
    previous_revision_id: REV_2,
    reported_hash: 'sha256_rev1_abcdef',
    effective_hash: 'sha256_merged_999',
    state: 'EFFECTIVE',
    drift_failures: 2,
    last_drift_at: '2026-12-10T18:03:30Z',
    updated_by: ADMIN_USER_ID,
    updated_at: '2026-12-10T18:04:00Z',
    effective_at: '2026-12-10T18:05:00Z',
  };
  let restartPollCount = 0;
  let unlinkPollCount = 0;
  let capturedPreviewBody: Record<string, unknown> | undefined;

  await page.route(`**/api/v1/users/${ADMIN_USER_ID}`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          id: ADMIN_USER_ID,
          username: 'it-admin',
          email: 'it-admin@example.test',
          display_name: 'ITAdmin',
          role: 'IT_ADMIN',
          additional_permissions: [],
          effective_permissions: [],
          status: 'ACTIVE',
          must_change_password: false,
          created_at: '2026-12-05T08:07:22Z',
          updated_at: '2026-12-05T09:46:49Z',
        },
        meta: {
          request_id: 'req-e2e-user-01',
        },
      }),
    });
  });

  await page.route(/\/api\/v1\/fleet\/agents(?:[/?].*)?$/, async (route) => {
    const url = new URL(route.request().url());
    const p = url.pathname;
    if (p === '/api/v1/fleet/agents/summary') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            generated_at: '2026-12-10T18:00:00Z',
            total_agents: 1,
            active_nodes: 1,
            online_active_agents: 1,
            offline_active_agents: 0,
            unknown_connectivity_active_agents: 0,
            active_online_rate: 1,
            stale_agents_24h: 0,
            recently_enrolled_24h: 1,
            by_status: { ACTIVE: 1, REVOKED: 0, UNKNOWN: 0 },
            by_config_state: {
              EFFECTIVE: 1,
              IN_PROGRESS: 0,
              FAILED: 0,
              DRIFT_OR_CONFLICT: 0,
              UNASSIGNED: 0,
            },
          },
        }),
      });
      return;
    }
    if (p === '/api/v1/fleet/agents') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              agent_id: AGENT_ID,
              trust_status: 'ACTIVE',
              node: { id: NODE_ID, name: 'edge-lin-01' },
              asset_association: {
                asset_association_id: ASSOC_ID,
                association_status: 'ACTIVE',
              },
            },
          ],
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_ID}`) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: AGENT_ID,
            trust_status: 'ACTIVE',
            node: { id: NODE_ID, name: 'edge-lin-01' },
            asset_association: {
              asset_association_id: ASSOC_ID,
              association_status: 'ACTIVE',
            },
          },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_ID}/runtime`) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: AGENT_ID,
            live: true,
            os: 'linux',
            env: 'prod',
            service_name: 'opamp-supervisor',
            service_version: '0.165.0',
            host_tags: { site: 'sg-01' },
            advertised_capabilities: ['AcceptsRemoteConfig', 'ReportsHealth'],
            available_components: {
              complete: true,
              reported_at: '2026-12-10T18:00:00Z',
              items: [
                { kind: 'receiver', type: 'host_metrics' },
                { kind: 'processor', type: 'batch' },
                { kind: 'exporter', type: 'otlp_http' },
              ],
            },
          },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_ID}/compatibility-check`) {
      const payload = JSON.parse(route.request().postData() ?? '{}') as {
        revision_id?: string;
      };
      const isCompatible = payload.revision_id === REV_2;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: isCompatible
            ? {
                compatible: true,
                reason: 'All required components available.',
                missing: [],
              }
            : {
                compatible: false,
                reason: 'Missing required components',
                missing: [{ kind: 'receiver', type: 'redis' }],
              },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_ID}/assignment`) {
      if (route.request().method() === 'PUT') {
        assignmentState = {
          ...assignmentState,
          managed_by: 'MANUAL',
          desired_revision_id: REV_2,
          desired_hash: 'sha256_rev2_999',
        };
        await route.fulfill({
          status: 202,
          contentType: 'application/json',
          body: JSON.stringify({ data: assignmentState }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: assignmentState }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_ID}/assignment/rollback`) {
      assignmentState = {
        ...assignmentState,
        managed_by: 'MANUAL',
        desired_revision_id: REV_1,
      };
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({ data: assignmentState }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_ID}/assignment/manual-lock`) {
      assignmentState = { ...assignmentState, managed_by: 'POLICY' };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: assignmentState }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_ID}/diagnostics`) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: AGENT_ID,
            overall_healthy: true,
            start_time_unix_nano: 1733800000,
            components_health: [
              {
                component_id: 'otlp_http',
                kind: 'exporter',
                pipeline: 'metrics',
                status: 'Healthy',
                healthy: true,
              },
            ],
            error_logs: ['2026-12-10T18:01:00Z INFO exporter ready'],
            truncated: false,
            redacted: true,
            captured_at: '2026-12-10T18:01:00Z',
          },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_ID}/audit-events`) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              event_id: 'evt-01',
              event_type: 'fleet.assignment.updated',
              occurred_at: '2026-12-10T18:02:00Z',
              actor: { email: 'it-admin@example.test' },
              action: 'ASSIGN',
              changes: [{ field: 'revision_id', after: REV_2 }],
            },
          ],
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_ID}/snapshots`) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            snapshot_id: 'snap-01',
            signal: 'traces',
            items: [{ trace_id: 'abc123', span_name: 'GET /health' }],
            truncated: false,
            captured_at: '2026-12-10T18:03:00Z',
          },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_ID}/restart`) {
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            operation_id: 'op-restart-01',
            agent_id: AGENT_ID,
            status: 'PENDING',
          },
        }),
      });
      return;
    }
    await route.continue();
  });

  await page.route(/\/api\/v1\/fleet\/revisions(?:[/?].*)?$/, async (route) => {
    const p = new URL(route.request().url()).pathname;
    if (p === '/api/v1/fleet/revisions') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              revision_id: REV_1,
              sha256: 'sha256_rev1_abcdef',
              required_components: [{ kind: 'receiver', type: 'host_metrics' }],
              source: 'COMPOSER',
              status: 'VALIDATED',
              description: 'Baseline metrics',
            },
            {
              revision_id: REV_2,
              sha256: 'sha256_rev2_999',
              required_components: [{ kind: 'exporter', type: 'debug' }],
              source: 'RAW_YAML',
              status: 'VALIDATED',
              description: 'Debug override',
            },
            {
              revision_id: REV_3,
              sha256: 'sha256_rev3_unassigned',
              required_components: [{ kind: 'receiver', type: 'otlp' }],
              source: 'RAW_YAML',
              status: 'VALIDATED',
              description: 'Unassigned library rev',
            },
          ],
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }
    if (p.startsWith('/api/v1/fleet/revisions/')) {
      const id = p.split('/').pop()!;
      const isRev1 = id === REV_1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            revision_id: id,
            sha256: isRev1 ? 'sha256_rev1_abcdef' : 'sha256_rev2_999',
            raw_yaml: isRev1
              ? `# yaml for ${id}\nreceivers:\n  host_metrics: {}`
              : `# yaml for ${id}\nreceivers:\n  nop: {}`,
            required_components: [
              { kind: 'receiver', type: isRev1 ? 'host_metrics' : 'nop' },
            ],
            source: isRev1 ? 'COMPOSER' : 'RAW_YAML',
            status: 'VALIDATED',
            description: isRev1 ? 'Baseline metrics' : 'Debug override',
            created_by: 'it-admin@example.test',
            created_at: '2026-12-10T17:50:00Z',
          },
        }),
      });
      return;
    }
    await route.continue();
  });

  await page.route(
    /\/api\/v1\/fleet\/asset-associations(?:[/?].*)?$/,
    async (route) => {
    const p = new URL(route.request().url()).pathname;
    if (p.endsWith('/unlink')) {
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            operation_id: 'op-unlink-01',
            asset_association_id: ASSOC_ID,
            status: 'ACCEPTED',
          },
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
            asset_association_id: ASSOC_ID,
            agent_id: AGENT_ID,
            node_id: NODE_ID,
            association_status: 'ACTIVE',
            created_at: '2026-12-10T10:00:00Z',
          },
        ],
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });

  await page.route('**/api/v1/fleet/preview', async (route) => {
    capturedPreviewBody = JSON.parse(route.request().postData() ?? '{}');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          before: [{ trace_id: 'abc123' }],
          after: [{ trace_id: 'abc123', env: 'preview' }],
          warnings: [],
        },
      }),
    });
  });

  await page.route('**/api/v1/fleet/operations/*', async (route) => {
    const opId = new URL(route.request().url()).pathname.split('/').pop()!;
    if (opId === 'op-restart-01') {
      restartPollCount += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            operation_id: opId,
            type: 'COLLECTOR_RESTART',
            target: { type: 'AGENT', id: AGENT_ID },
            status: restartPollCount >= 2 ? 'VERIFIED_HEALTHY' : 'PENDING',
            requested_at: '2026-12-10T18:04:00Z',
          },
        }),
      });
      return;
    }
    unlinkPollCount += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          operation_id: opId,
          type: 'AGENT_UNLINK',
          target: { type: 'ASSET_ASSOCIATION', id: ASSOC_ID },
          status: unlinkPollCount >= 2 ? 'REQUIRES_ATTENTION' : 'ACCEPTED',
          error:
            unlinkPollCount >= 2
              ? { code: 'SUPERVISOR_UNREACHABLE', message: 'Host timed out' }
              : null,
          requested_at: '2026-12-10T18:05:00Z',
        },
      }),
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  await page.goto('/fleet');

  // Open 45% Agent Detail Panel by clicking directly on the Node name in the row
  await page.getByText('edge-lin-01').click();
  const drawer = page.getByRole('dialog', { name: 'edge-lin-01' });
  await expect(drawer.getByRole('heading', { name: 'edge-lin-01' })).toBeVisible();
  await expect(drawer.getByText('Online')).toBeVisible();
  await expect(drawer.getByText('RECEIVER', { exact: true })).toBeVisible();
  await expect(drawer.getByText('host_metrics')).toBeVisible();

  // Config & Preview tab + Governance + YAML Diff + Assignment History + Assign + Release Lock + Snapshot Preview
  await drawer.getByRole('tab', { name: 'Config & Preview' }).click();
  await expect(drawer.getByText('Hash Converged (reported = desired)')).toBeVisible();
  await expect(drawer.getByText('2 drift failures')).toBeVisible();
  await expect(drawer.getByText('enr-001')).toBeVisible();
  await expect(drawer.getByText('pol-default').first()).toBeVisible();
  await expect(drawer.getByText('it-admin', { exact: true }).first()).toBeVisible();
  await expect(
    drawer.getByRole('button', { name: `Copy ID ${ADMIN_USER_ID}` }).first()
  ).toBeVisible();
  await expect(drawer.getByText(`# yaml for ${REV_1}`)).toBeVisible();

  await drawer.getByRole('button', { name: 'Diff vs Previous' }).click();
  await expect(drawer.getByText('Semantic', { exact: true })).toBeVisible();
  await expect(drawer.getByText('receivers.host_metrics')).toBeVisible();
  await expect(drawer.getByText('receivers.nop')).toBeVisible();
  await drawer.getByRole('button', { name: 'Line Diff' }).click();
  await expect(drawer.getByText('+2', { exact: true })).toBeVisible();
  await expect(drawer.getByText('-2', { exact: true })).toBeVisible();
  await expect(drawer.getByText('nop: {}')).toBeVisible();
  await drawer.getByRole('button', { name: 'Diff vs Previous' }).click();

  await expect(drawer.getByText('2 records')).toBeVisible();
  await expect(drawer.getByText('Active', { exact: true })).toBeVisible();
  await expect(drawer.getByText('Superseded', { exact: true })).toBeVisible();
  await expect(drawer.getByText('Current', { exact: true })).toBeVisible();
  await drawer.getByRole('button', { name: 'Rollback to this Revision' }).click();
  const rollbackModal = page.getByRole('dialog', {
    name: 'Rollback Config Revision',
  });
  await expect(rollbackModal).toBeVisible();
  await expect(rollbackModal.locator('#rollback-target-revision')).toHaveValue(
    REV_2
  );
  await expect(
    rollbackModal.locator('#rollback-target-revision option')
  ).toHaveCount(1);
  await expect(
    rollbackModal.locator(`#rollback-target-revision option[value="${REV_1}"]`)
  ).toHaveCount(0);
  await expect(
    rollbackModal.locator(`#rollback-target-revision option[value="${REV_3}"]`)
  ).toHaveCount(0);
  await expect(rollbackModal.getByText('receivers.nop')).toBeVisible();
  await rollbackModal.getByRole('button', { name: 'Cancel' }).click();

  await drawer.getByRole('button', { name: 'Assign Revision' }).first().click();
  const assignModal = page.getByRole('dialog').last();
  await assignModal.getByRole('button', { name: 'Check Compatibility' }).click();
  await expect(assignModal.getByText('Incompatible · 1 missing')).toBeVisible();
  await expect(assignModal.getByText('Missing Components (1)')).toBeVisible();
  await expect(assignModal.getByText('receiver/redis')).toBeVisible();

  await assignModal.getByText('rev22222…').click();
  await expect(assignModal.getByText(`# yaml for ${REV_2}`)).toBeVisible();
  await assignModal.getByRole('button', { name: 'Check Compatibility' }).click();
  await expect(assignModal.getByText('Compatible', { exact: true })).toBeVisible();
  await expect(assignModal.getByText('Missing Components')).toHaveCount(0);

  await assignModal.getByRole('button', { name: 'Diff vs Current' }).click();
  await expect(assignModal.getByText('receivers.nop')).toBeVisible();
  await assignModal.getByRole('button', { name: 'Assign Revision' }).click();

  await expect(drawer.getByText('Manual', { exact: true })).toBeVisible();
  await drawer.getByRole('button', { name: 'Release Lock' }).click();
  await page
    .getByRole('dialog')
    .last()
    .getByRole('button', { name: 'Release Lock' })
    .click();
  await expect(drawer.getByText('Policy', { exact: true })).toBeVisible();

  await drawer.getByRole('button', { name: 'Live Preview' }).click();
  const previewModal = page.getByRole('dialog').last();
  await previewModal.getByRole('button', { name: 'Capture Snapshot' }).click();
  await expect(previewModal.getByText('Captured 1 item')).toBeVisible();
  await previewModal.getByRole('button', { name: 'Run Preview' }).click();
  await expect(previewModal.getByText('BEFORE (1 items)')).toBeVisible();
  await expect(previewModal.getByText('AFTER (1 items)')).toBeVisible();
  expect(capturedPreviewBody?.signal).toBe('traces');
  await previewModal.getByLabel('Close modal').click();

  // Diagnostics & Activity tab
  await drawer.getByRole('tab', { name: 'Diagnostics & Activity' }).click();
  await expect(drawer.getByText('Healthy', { exact: true }).first()).toBeVisible();
  await expect(drawer.getByText('otlp_http').first()).toBeVisible();
  await expect(drawer.getByText('exporter · metrics')).toBeVisible();
  await expect(drawer.getByText('it-admin@example.test')).toBeVisible();

  // Restart Operation Banner -> VERIFIED_HEALTHY
  await drawer.getByRole('button', { name: 'Remote Restart' }).click();
  await page.getByRole('button', { name: 'Confirm Restart' }).click();
  await expect(drawer.getByText('VERIFIED HEALTHY')).toBeVisible({
    timeout: 15_000,
  });

  // Unlink with Asset button in header -> modal with target asset details -> REQUIRES_ATTENTION banner
  await drawer.getByRole('button', { name: 'Unlink with Asset' }).click();
  const unlinkModal = page.getByRole('dialog', {
    name: 'Unlink Agent from Asset',
  });
  await expect(unlinkModal).toBeVisible();
  await expect(unlinkModal.getByText('edge-lin-01')).toBeVisible();
  await expect(unlinkModal.getByText(ASSOC_ID)).toBeVisible();
  await unlinkModal.getByRole('button', { name: 'Confirm Unlink' }).click();
  await expect(drawer.getByText('REQUIRES ATTENTION')).toBeVisible({
    timeout: 15_000,
  });
  await expect(drawer.getByText('Host timed out')).toBeVisible();

  await page.evaluate(() => document.documentElement.classList.add('light'));
  const hasOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );
  expect(hasOverflow).toBe(false);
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
