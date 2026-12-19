import { expect, test } from '@playwright/test';
import {
  ADMIN_USER_ID,
  AGENT_1,
  mockFleetAuthAndUsers,
  REV_A,
} from './helpers/fleet-phase5-mocks';

test('Đợt 2 Stack Builder, Egress Lock, SecretGuard Fallback, Env Readiness & Batch 2 UI', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await mockFleetAuthAndUsers(page, () => false);

  let bundleAttempts = 0;
  let compatCheckCount = 0;
  let upgradePollCount = 0;
  let capturedBundlePayload: Record<string, unknown> | undefined;
  let capturedUpgradePayload: Record<string, unknown> | undefined;
  let capturedDeployPayload: Record<string, unknown> | undefined;
  let capturedPolicyPayload: Record<string, unknown> | undefined;
  const seenAuditExports: string[] = [];

  await page.route('**/api/v1/fleet/catalog/components*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          catalog_version: 'v2.4.0',
          items: [
            {
              kind: 'receiver',
              type: 'host_metrics',
              display_name: 'Host Metrics',
              supported_signals: ['metrics'],
              platforms: ['linux', 'windows'],
              json_schema: {
                type: 'object',
                properties: {
                  collection_interval: { type: 'string' },
                },
              },
            },
            {
              kind: 'receiver',
              type: 'windowsperfcounters',
              display_name: 'Windows Perf Counters',
              supported_signals: ['metrics'],
              platforms: ['windows'],
              json_schema: { type: 'object', properties: {} },
            },
            {
              kind: 'exporter',
              type: 'otlphttp',
              display_name: 'OTLP HTTP Egress',
              supported_signals: ['metrics', 'logs', 'traces'],
              platforms: ['linux', 'windows'],
              json_schema: {
                type: 'object',
                properties: {
                  endpoint: { type: 'string' },
                  auth: { type: 'object' },
                },
              },
            },
          ],
        },
        meta: { request_id: 'req-cat' },
      }),
    });
  });

  await page.route(/\/api\/v1\/fleet\/templates/, async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;
    if (p === '/api/v1/fleet/templates') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              template_id: 'tpl-host',
              name: 'Host Baseline',
              description: 'CPU & Memory host scrapers',
              stack: 'host',
              signal: 'metrics',
              platforms: ['linux', 'windows'],
            },
            {
              template_id: 'tpl-redis',
              name: 'Redis Cache Monitor',
              description: 'Collects Redis metrics',
              stack: 'redis',
              signal: 'metrics',
              platforms: ['linux'],
              params_schema: {
                type: 'object',
                properties: {
                  password: { type: 'string' },
                },
              },
            },
            {
              template_id: 'tpl-win-eventlog',
              name: 'Windows Event Log',
              stack: 'application',
              signal: 'logs',
              platforms: ['windows'],
            },
          ],
          meta: { request_id: 'req-tpl' },
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }
    if (p === '/api/v1/fleet/templates/instantiate-bundle') {
      capturedBundlePayload = JSON.parse(req.postData() ?? '{}');
      bundleAttempts += 1;
      if (bundleAttempts === 1) {
        await route.fulfill({
          status: 400,
          contentType: 'application/problem+json',
          body: JSON.stringify({
            type: 'about:blank',
            title: 'Bad Request',
            status: 400,
            detail: 'Conflicting host_metrics pipeline keys between templates.',
            code: 'TEMPLATE_BUNDLE_CONFLICT',
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            draft_json: {
              schema_version: 'v1',
              receivers: [{ type: 'host_metrics', config: { collection_interval: '30s' } }],
              exporters: [
                {
                  type: 'otlphttp',
                  config: {
                    endpoint: '${env:OTEL_GATEWAY_ENDPOINT}',
                    auth: { authenticator: 'bearertokenauth' },
                  },
                },
              ],
              pipelines: [
                { signal: 'metrics', receivers: ['host_metrics'], exporters: ['otlphttp'] },
              ],
            },
            raw_yaml_preview: 'receivers:\n  host_metrics:\n    collection_interval: 30s',
            required_components: [
              { kind: 'receiver', type: 'host_metrics' },
              { kind: 'exporter', type: 'otlphttp' },
            ],
            referenced_env_vars: ['OTEL_GATEWAY_ENDPOINT', 'REDIS_PASSWORD'],
          },
          meta: { request_id: 'req-bundle' },
        }),
      });
      return;
    }
    await route.fallback();
  });

  await page.route(/\/api\/v1\/fleet\/revisions/, async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;
    if (p === '/api/v1/fleet/revisions') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              revision_id: REV_A,
              sha256: 'abc123def456',
              source: 'COMPOSER',
              status: 'VALIDATED',
              description: 'Stack revision',
              required_components: [{ kind: 'receiver', type: 'host_metrics' }],
              referenced_env_vars: ['OTEL_GATEWAY_ENDPOINT', 'DB_DSN'],
              created_by: ADMIN_USER_ID,
              created_at: '2026-12-17T08:00:00Z',
            },
          ],
          meta: { request_id: 'req-rev-list' },
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/revisions/${REV_A}`) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            revision_id: REV_A,
            sha256: 'abc123def456',
            source: 'COMPOSER',
            status: 'VALIDATED',
            description: 'Stack revision',
            required_components: [{ kind: 'receiver', type: 'host_metrics' }],
            referenced_env_vars: ['OTEL_GATEWAY_ENDPOINT', 'DB_DSN'],
            raw_yaml: 'receivers:\n  host_metrics: {}\n',
          },
          meta: { request_id: 'req-rev' },
        }),
      });
      return;
    }
    await route.fallback();
  });

  await page.route(/\/api\/v1\/fleet\/agents/, async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;
    if (p === '/api/v1/fleet/agents/summary') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            generated_at: '2026-12-17T09:00:00Z',
            lifecycle: { total_agents: 1, active_nodes: 1, recently_enrolled_24h: 1, by_trust_status: { ACTIVE: 1, REVOKED: 0 } },
            connectivity: { by_status: { ONLINE: 1, OFFLINE: 0 }, online_rate: 1, stale_24h: 0 },
            configuration: { by_state: { CONVERGED: 1, PENDING: 0, ERROR: 0, UNASSIGNED: 0 } },
          },
          meta: { request_id: 'req-sum' },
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
              agent_id: AGENT_1,
              trust_status: 'ACTIVE',
              node: { id: 'node-1', name: 'linux-prod-01' },
              asset_association: { asset_association_id: 'assoc-1', association_status: 'ACTIVE' },
            },
          ],
          meta: { request_id: 'req-agents' },
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_1}`) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: AGENT_1,
            trust_status: 'ACTIVE',
            node: { id: 'node-1', name: 'linux-prod-01' },
            asset_association: { asset_association_id: 'assoc-1', association_status: 'ACTIVE' },
          },
          meta: { request_id: 'req-agent' },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_1}/runtime`) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: AGENT_1,
            live: true,
            os: 'linux',
            env: 'prod',
            service_name: 'ar-imms-otelcol',
            service_version: '0.114.0',
            host_tags: { env: 'prod' },
            configured_env_keys: ['OTEL_GATEWAY_ENDPOINT'],
            advertised_capabilities: ['AcceptsRemoteConfig', 'AcceptsRestartCommand'],
            available_components: { complete: true, items: [{ kind: 'receiver', type: 'host_metrics' }] },
          },
          meta: { request_id: 'req-rt' },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_1}/restart` && req.method() === 'POST') {
      capturedUpgradePayload = JSON.parse(req.postData() ?? '{}');
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            operation_id: 'op-upgrade-01',
            agent_id: AGENT_1,
            status: 'PENDING',
            operation_type: 'BINARY_UPGRADE',
            package_name: 'ar-imms-otelcol',
            previous_version: '0.114.0',
            target_version: '0.115.0',
            package_status: 'PENDING',
            rolled_back: false,
            previous_start_time_unix_nano: '1700000000000000000',
            new_start_time_unix_nano: '',
            requested_at: '2026-12-17T09:00:00Z',
          },
          meta: { request_id: 'req-upg' },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_1}/assignment`) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: AGENT_1,
            managed_by: 'MANUAL',
            desired_revision_id: REV_A,
            desired_hash: 'h1',
            reported_hash: 'h1',
            state: 'CONVERGED',
          },
          meta: { request_id: 'req-asg' },
        }),
      });
      return;
    }
    if (p === `/api/v1/fleet/agents/${AGENT_1}/compatibility-check`) {
      compatCheckCount += 1;
      const isCompatible = compatCheckCount > 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: isCompatible
            ? {
                compatible: true,
                missing: [],
                missing_env_vars: [],
              }
            : {
                compatible: false,
                missing: [{ kind: 'receiver', type: 'redis' }],
                missing_env_vars: ['DB_DSN'],
              },
          meta: { request_id: 'req-compat' },
        }),
      });
      return;
    }
    if (p.endsWith('/audit-events')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: [], meta: { request_id: 'req-au' }, pagination: { type: 'cursor', next_cursor: null } }),
      });
      return;
    }
    await route.fallback();
  });

  await page.route(/\/api\/v1\/fleet\/asset-associations/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: [], meta: { request_id: 'req-assoc' }, pagination: { type: 'cursor', next_cursor: null } }),
    });
  });

  await page.route('**/api/v1/fleet/operations/*', async (route) => {
    upgradePollCount += 1;
    const done = upgradePollCount >= 2;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          operation_id: 'op-upgrade-01',
          type: 'BINARY_UPGRADE',
          agent_id: AGENT_1,
          target: { type: 'AGENT', id: AGENT_1 },
          status: done ? 'VERIFIED_HEALTHY' : 'PENDING',
          previous_start_time: '1700000000000000000',
          new_start_time: done ? '1700000100000000000' : '',
          requested_at: '2026-12-17T09:00:00Z',
          completed_at: done ? '2026-12-17T09:01:00Z' : null,
          error: null,
          upgrade: {
            package_name: 'ar-imms-otelcol',
            previous_version: '0.114.0',
            target_version: '0.115.0',
            ...(done ? { new_version: '0.115.0' } : {}),
            package_status: done ? 'INSTALLED' : 'DOWNLOADING',
            rolled_back: false,
          },
        },
        meta: { request_id: 'req-op' },
      }),
    });
  });

  await page.route('**/api/v1/fleet/deployments', async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;
    if (req.method() === 'POST') {
      capturedDeployPayload = JSON.parse(req.postData() ?? '{}');
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            deployment_id: 'dep-canary-1',
            revision_id: REV_A,
            revision_hash: 'abc123',
            force_override: false,
            strategy: 'canary',
            canary_percent: 25,
            current_wave: 1,
            total_waves: 4,
            total_targets: 1,
            status: 'IN_PROGRESS',
            summary: { total: 1, queued: 1, dispatched: 0, skipped: 0, pending: 1, converged: 0, error: 0 },
            created_by: ADMIN_USER_ID,
            created_at: '2026-12-17T09:00:00Z',
            updated_at: '2026-12-17T09:00:00Z',
            deduplicated: false,
          },
          meta: { request_id: 'req-dep-post' },
        }),
      });
      return;
    }
    if (p === '/api/v1/fleet/deployments/dep-canary-1') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            deployment_id: 'dep-canary-1',
            revision_id: REV_A,
            revision_hash: 'abc123',
            force_override: false,
            strategy: 'canary',
            canary_percent: 25,
            current_wave: 1,
            total_waves: 4,
            status: 'IN_PROGRESS',
            summary: { total: 1, queued: 1, dispatched: 0, skipped: 0, pending: 1, converged: 0, error: 0 },
            targets: [
              { agent_id: AGENT_1, managed_by: 'POLICY', state: 'QUEUED', assignment_state: 'PENDING', wave_index: 1 },
            ],
            created_by: ADMIN_USER_ID,
            created_at: '2026-12-17T09:00:00Z',
            updated_at: '2026-12-17T09:00:00Z',
          },
          meta: { request_id: 'req-dep-detail' },
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [],
        meta: { request_id: 'req-dep-list' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });

  await page.route(/\/api\/v1\/fleet\/policies/, async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;
    if (req.method() === 'POST') {
      capturedPolicyPayload = JSON.parse(req.postData() ?? '{}');
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            policy_id: 'pol-cel-01',
            name: String(capturedPolicyPayload?.name ?? 'cel-policy'),
            selector: { os: 'linux' },
            selector_cel: String(capturedPolicyPayload?.selector_cel ?? ''),
            priority: 50,
            desired_revision_id: REV_A,
            enabled: true,
            matched_agents: [],
            overridden_warnings: [],
            overridden_manual_agents: [],
          },
          meta: { request_id: 'req-pol-post' },
        }),
      });
      return;
    }
    if (p === '/api/v1/fleet/policies/pol-cel-01') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            policy_id: 'pol-cel-01',
            name: 'cel-priority-rule',
            selector: { os: 'linux' },
            selector_cel: 'os == "linux"',
            priority: 50,
            desired_revision_id: REV_A,
            enabled: true,
            matched_agents: [],
            overridden_warnings: [],
            overridden_manual_agents: [],
          },
          meta: { request_id: 'req-pol-detail' },
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: [], meta: { request_id: 'req-pol' }, pagination: { type: 'cursor', next_cursor: null } }),
    });
  });

  await page.route(/\/api\/v1\/fleet\/audit-events/, async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('verify_hash_chain') === 'true') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: { valid: true, checked_count: 42 },
          meta: { request_id: 'req-verify' },
        }),
      });
      return;
    }
    const exp = url.searchParams.get('export');
    if (exp) {
      seenAuditExports.push(exp);
      await route.fulfill({
        status: 200,
        contentType: exp === 'ndjson' ? 'application/x-ndjson' : 'text/plain',
        body: exp === 'ndjson' ? '{"event_id":"e1"}\n' : 'CEF:0|AR-IMMS|Fleet|1.0|audit|ok|3|\n',
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: [], meta: { request_id: 'req-au-list' }, pagination: { type: 'cursor', next_cursor: null } }),
    });
  });

  // Sign in cleanly via standard login
  await page.goto('/login');
  await page.getByLabel('Email or username').fill('it-admin@example.test');
  await page.getByRole('textbox', { name: 'Password' }).fill('Password123!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((u) => !u.pathname.endsWith('/login'));

  // 0. Fleet Inventory: Agent Env Readiness & Bootstrap CA Certificates
  await page.goto('/fleet');
  await page.getByText('linux-prod-01').first().click();
  const agentDrawer = page.getByRole('dialog', { name: 'linux-prod-01' });
  await expect(agentDrawer.getByText('Configured Collector Env Keys')).toBeVisible();
  await expect(agentDrawer.getByText('OTEL_GATEWAY_ENDPOINT')).toBeVisible();
  await agentDrawer.getByRole('tab', { name: 'Config & Preview' }).click();
  await expect(agentDrawer.getByText('Configured', { exact: true })).toBeVisible();
  await expect(agentDrawer.getByText('Not set', { exact: true })).toBeVisible();

  // Mode B Remote Binary Upgrade trigger & operation banner polling
  await agentDrawer.getByRole('button', { name: 'Upgrade Binary' }).click();
  const upgradeModal = page.getByRole('dialog', {
    name: 'Upgrade Collector Binary (Mode B)',
  });
  await expect(upgradeModal).toBeVisible();
  await upgradeModal.getByLabel('Target Version').fill('0.115.0');
  await upgradeModal.getByRole('button', { name: 'Start Upgrade' }).click();
  expect(capturedUpgradePayload).toEqual({
    upgrade_binary: true,
    target_version: '0.115.0',
  });
  await expect(
    agentDrawer.getByText('Binary Upgrade (ar-imms-otelcol)')
  ).toBeVisible();
  await expect(agentDrawer.getByText('Installed')).toBeVisible({
    timeout: 15_000,
  });
  await expect(agentDrawer.getByText('0.115.0')).toBeVisible();
  await agentDrawer.getByLabel('Dismiss operation status').click();
  await agentDrawer.getByLabel('Close agent detail panel').click();

  await page.getByRole('button', { name: 'Enroll Agent' }).click();
  const enrollModal = page.getByRole('dialog', { name: 'Enroll Agent' });
  await expect(enrollModal.getByText('Bootstrap CA Certificates')).toBeVisible();
  await enrollModal.getByText('Bootstrap CA Certificates').click();
  await expect(enrollModal.getByRole('link', { name: 'fleet.crt' })).toBeVisible();
  await expect(enrollModal.getByRole('link', { name: 'ingress.crt' })).toBeVisible();
  await enrollModal.getByRole('button', { name: 'Close', exact: true }).click();

  // 1. Visual Composer: Stack Builder + Egress Lock + Env Vars list
  await page.goto('/fleet/configurations');
  await page.getByRole('button', { name: 'Visual Composer', exact: true }).click();
  const composer = page.getByRole('dialog', { name: 'Visual Composer' });
  await expect(composer.getByText('Managed egress · Raw YAML')).toBeVisible();
  await composer.getByRole('tab', { name: 'Linux' }).click();
  await expect(composer.getByText('Windows Perf Counters')).toHaveCount(0);

  await composer.getByRole('button', { name: 'Stack Builder' }).click();
  const stackModal = page.getByRole('dialog', { name: 'Stack Builder' });
  await expect(stackModal.getByText('Windows Event Log')).toHaveCount(0);
  await stackModal.getByLabel('Select template Host Baseline').check();
  await stackModal.getByLabel('Select template Redis Cache Monitor').check();
  await stackModal.getByLabel('Inherit live config (merge)').check();

  // First click returns 400 TEMPLATE_BUNDLE_CONFLICT
  await stackModal.getByRole('button', { name: 'Instantiate Bundle (2)' }).click();
  await expect(stackModal.getByText('Template bundle conflict')).toBeVisible();
  // Retry succeeds
  await stackModal.getByRole('button', { name: 'Instantiate Bundle (2)' }).click();
  await expect(stackModal).toHaveCount(0);
  expect(capturedBundlePayload).toEqual({
    items: [{ template_id: 'tpl-host' }, { template_id: 'tpl-redis' }],
    inherit_live: true,
  });

  // Referenced env vars list & Egress Lock on otlphttp node
  await expect(composer.getByText('${env:REDIS_PASSWORD}')).toBeVisible();
  await composer.getByRole('button', { name: 'EXPORTER otlphttp (Egress Locked)' }).click();
  await expect(composer.getByText('Egress Locked')).toBeVisible();
  await expect(composer.getByRole('button', { name: 'Remove otlphttp' })).toBeDisabled();
  await expect(composer.getByText('Managed · Locked').first()).toBeVisible();
  await composer.getByLabel('Close modal').click();

  // 2. SecretGuard ${env:VAR:-default} in Raw YAML
  await page.getByRole('button', { name: 'New from YAML' }).click();
  const rawModal = page.getByRole('dialog', { name: 'Raw YAML Revision' });
  const yamlBox = rawModal.getByLabel('Raw OpenTelemetry Collector YAML');
  await yamlBox.fill('exporters:\n  otlphttp:\n    headers:\n      Authorization: "${env:OTEL_TOKEN:-fallback123}"\n');
  await expect(rawModal.getByText(/Env fallback literal/)).toBeVisible();
  await rawModal.getByRole('button', { name: /Use \$\{env:OTEL_TOKEN\}/ }).click();
  await expect(yamlBox).toHaveValue(/\$\{env:OTEL_TOKEN\}/);
  await rawModal.getByRole('button', { name: 'Cancel' }).click();

  // 3. Revision Compatibility inline missing_env_vars
  await page.locator('tbody tr').first().click();
  const revDrawer = page.getByRole('dialog').last();
  await revDrawer.getByRole('button', { name: 'Check Compatibility' }).click();
  const compatModal = page.getByRole('dialog', { name: 'Check Agent Compatibility' });
  await compatModal.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(compatModal.getByText('receiver/redis')).toBeVisible();
  await expect(compatModal.getByText('${env:DB_DSN}')).toBeVisible();
  await compatModal.getByLabel('Close modal').click();
  await revDrawer.getByLabel('Close revision detail panel').click();

  // 4. Batch 2 Deployment Strategy (Canary)
  await page.goto('/fleet/deployments');
  await page.getByRole('button', { name: 'New Deployment' }).click();
  const wizard = page.getByRole('dialog', { name: 'New Bulk Deployment' });
  await wizard.getByText('Stack revision').click();
  await wizard.getByRole('button', { name: 'Next' }).click();
  await wizard.getByLabel('Select target linux-prod-01').check();
  await wizard.getByRole('button', { name: 'Next' }).click();
  await wizard.getByRole('button', { name: 'Next' }).click();
  await wizard.getByRole('radio', { name: /Canary/ }).click();
  await wizard.getByLabel(/Canary Percent/).fill('25');
  await wizard.getByRole('button', { name: 'Start Deployment' }).click();
  expect(capturedDeployPayload?.strategy).toBe('canary');
  expect(capturedDeployPayload?.canary_percent).toBe(25);

  // 5. Batch 2 Policy Priority & CEL
  await page.goto('/fleet/policies');
  await page.getByRole('button', { name: 'Create Policy' }).click();
  const polModal = page.getByRole('dialog', { name: 'Create Policy' });
  await polModal.getByLabel('Policy Name').fill('cel-priority-rule');
  await polModal.getByLabel(/Priority/).fill('50');
  await polModal.getByLabel(/CEL Selector Expression/).fill('os == "linux"');
  await polModal.getByText('Stack revision').click();
  await polModal.getByRole('button', { name: 'Create Policy' }).click();
  expect(capturedPolicyPayload?.priority).toBe(50);
  expect(capturedPolicyPayload?.selector_cel).toBe('os == "linux"');

  // 6. Batch 2 Audit Verify Hash Chain & Export NDJSON/CEF
  await page.goto('/fleet/audit');
  await page.getByRole('button', { name: 'Verify Chain' }).click();
  await expect(page.getByText('Hash chain valid · 42 events checked')).toBeVisible();
  await page.getByRole('button', { name: 'Export NDJSON' }).click();
  await page.getByRole('button', { name: 'Export CEF' }).click();
  await expect.poll(() => seenAuditExports).toEqual(['ndjson', 'cef']);

  expect(pageErrors).toEqual([]);
});
