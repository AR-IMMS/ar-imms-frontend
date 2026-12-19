import type { Page } from '@playwright/test';
import type { FleetPolicySummaryItem } from '@/types/fleet-rollout';

export const ADMIN_USER_ID = '00000000-0000-4000-8000-000000000001';
export const REV_A = 'aaaa0000-0000-4000-8000-000000000001';
export const REV_B = 'bbbb0000-0000-4000-8000-000000000002';
export const AGENT_1 = '11111111-1111-4111-8111-111111111111';
export const AGENT_2 = '22222222-2222-4222-8222-222222222222';
export const POL_1 = 'pol-linux-metrics';
export const POL_2 = 'pol-linux-conflict';

export async function mockFleetAuthAndUsers(
  page: Page,
  isReadOnly: () => boolean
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
          role: isReadOnly() ? 'OPERATOR' : 'IT_ADMIN',
          additional_permissions: [],
          effective_permissions: isReadOnly()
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
}

export async function setupPolicyMocks(
  page: Page,
  callbacks: {
    onReleaseLock: (_agentId: string) => void;
    onPatchPolicy: (_id: string, _body: Record<string, unknown>) => void;
    onCreatePolicy: (_body: Record<string, unknown>) => void;
    onDeletePolicy: (_id: string) => void;
  }
) {
  let policies: FleetPolicySummaryItem[] = [
    {
      policy: {
        policy_id: POL_1,
        name: 'prod-linux-metrics',
        selector: { os: 'linux', env: 'prod' },
        desired_revision_id: REV_A,
        enabled: true,
        created_by: ADMIN_USER_ID,
        created_at: '2026-12-11T08:00:00Z',
        updated_at: '2026-12-11T08:00:00Z',
      },
      matched_count: 2,
      overridden_warning_count: 1,
      overridden_manual_count: 1,
    },
    {
      policy: {
        policy_id: POL_2,
        name: 'linux-debug-override',
        selector: { os: 'linux' },
        desired_revision_id: REV_B,
        enabled: true,
        created_by: ADMIN_USER_ID,
        created_at: '2026-12-11T08:05:00Z',
        updated_at: '2026-12-11T08:05:00Z',
      },
      matched_count: 1,
      overridden_warning_count: 1,
      overridden_manual_count: 0,
    },
  ];
  let released = false;

  await page.route(/\/api\/v1\/fleet\/revisions/, async (route) => {
    const revA = {
      revision_id: REV_A,
      sha256: 'aaaa1234567890',
      raw_yaml: 'receivers:\n  host_metrics: {}\n',
      required_components: [{ kind: 'receiver', type: 'host_metrics' }],
      source: 'RAW_YAML',
      status: 'VALIDATED',
      description: 'Prod metrics',
      created_by: ADMIN_USER_ID,
      created_at: '2026-12-11T08:00:00Z',
    };
    const revB = {
      ...revA,
      revision_id: REV_B,
      sha256: 'bbbb1234567890',
      description: 'Debug config',
    };
    const url = route.request().url();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        url.includes(REV_A)
          ? { data: revA, meta: { request_id: 'req-ra' } }
          : url.includes(REV_B)
            ? { data: revB, meta: { request_id: 'req-rb' } }
            : {
                data: [revA, revB],
                meta: { request_id: 'req-revs' },
                pagination: { type: 'cursor', next_cursor: null },
              }
      ),
    });
  });

  await page.route(/\/api\/v1\/fleet\/agents/, async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;
    if (p.endsWith('/manual-lock') && req.method() === 'DELETE') {
      released = true;
      callbacks.onReleaseLock(AGENT_2);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: AGENT_2,
            managed_by: 'POLICY',
            desired_revision_id: REV_A,
            desired_hash: 'aaaa1234567890',
            state: 'PENDING',
          },
          meta: { request_id: 'req-unlock' },
        }),
      });
      return;
    }
    if (p.endsWith('/runtime')) {
      const isSecond = p.includes(AGENT_2);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: isSecond ? AGENT_2 : AGENT_1,
            live: true,
            os: 'linux',
            env: 'prod',
            host_tags: { rack: 'R01' },
            advertised_capabilities: [],
            available_components: { complete: true, items: [] },
          },
          meta: { request_id: 'req-rt' },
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
            agent_id: AGENT_1,
            trust_status: 'ACTIVE',
            node: { id: 'node-1', name: 'linux-prod-01' },
            asset_association: null,
          },
          {
            agent_id: AGENT_2,
            trust_status: 'ACTIVE',
            node: { id: 'node-2', name: 'linux-prod-02' },
            asset_association: null,
          },
        ],
        meta: { request_id: 'req-agents' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });

  await page.route(/\/api\/v1\/fleet\/policies/, async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;

    if (p === '/api/v1/fleet/policies' && req.method() === 'POST') {
      const body = JSON.parse(req.postData() ?? '{}') as Record<
        string,
        unknown
      >;
      callbacks.onCreatePolicy(body);
      const created = {
        policy_id: 'pol-created-03',
        name: String(body.name ?? 'new-policy'),
        selector: (body.selector as Record<string, string>) ?? { os: 'linux' },
        ...(typeof body.selector_cel === 'string'
          ? { selector_cel: body.selector_cel }
          : {}),
        priority: typeof body.priority === 'number' ? body.priority : 0,
        desired_revision_id: String(body.desired_revision_id ?? REV_A),
        enabled: body.enabled !== false,
        created_by: ADMIN_USER_ID,
        created_at: '2026-12-11T09:00:00Z',
        updated_at: '2026-12-11T09:00:00Z',
      };
      policies = [
        {
          policy: created,
          matched_count: 2,
          overridden_warning_count: 1,
          overridden_manual_count: 0,
        },
        ...policies,
      ];
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            ...created,
            matched_agents: [AGENT_1, AGENT_2],
            overridden_warnings: [
              {
                agent_id: AGENT_1,
                winning_policy_id: POL_2,
                winning_policy_name: 'linux-debug-override',
              },
            ],
            overridden_manual_agents: [],
          },
          meta: { request_id: 'req-pol-create' },
        }),
      });
      return;
    }

    const match = p.match(/^\/api\/v1\/fleet\/policies\/([^/]+)$/);
    if (match) {
      const id = decodeURIComponent(match[1]);
      if (req.method() === 'DELETE') {
        callbacks.onDeletePolicy(id);
        policies = policies.filter((item) => item.policy.policy_id !== id);
        await route.fulfill({ status: 204 });
        return;
      }
      if (req.method() === 'PATCH') {
        const body = JSON.parse(req.postData() ?? '{}') as Record<
          string,
          unknown
        >;
        callbacks.onPatchPolicy(id, body);
        policies = policies.map((item) =>
          item.policy.policy_id === id
            ? {
                ...item,
                policy: {
                  ...item.policy,
                  ...(typeof body.name === 'string' ? { name: body.name } : {}),
                  ...(typeof body.enabled === 'boolean'
                    ? { enabled: body.enabled }
                    : {}),
                },
              }
            : item
        );
        const updated = policies.find((i) => i.policy.policy_id === id)!.policy;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            data: {
              policy: updated,
              matched_agents: [AGENT_1, AGENT_2],
              overridden_warnings: [
                {
                  agent_id: AGENT_1,
                  winning_policy_id: POL_2,
                  winning_policy_name: 'linux-debug-override',
                },
              ],
              overridden_manual_agents: released ? [] : [AGENT_2],
            },
            meta: { request_id: 'req-pol-patch' },
          }),
        });
        return;
      }

      const found = policies.find((i) => i.policy.policy_id === id)?.policy;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            ...(found ?? policies[0].policy),
            matched_agents: [AGENT_1, AGENT_2],
            overridden_warnings: [
              {
                agent_id: AGENT_1,
                winning_policy_id: POL_2,
                winning_policy_name: 'linux-debug-override',
              },
            ],
            overridden_manual_agents:
              id === POL_1 && !released ? [AGENT_2] : [],
          },
          meta: { request_id: 'req-pol-detail' },
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: policies,
        meta: { request_id: 'req-pol-list' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });
}

export async function setupAgentDiagnosticsMocks(
  page: Page,
  opts: {
    isConflictMode: () => boolean;
    onDiagnosticsRequest: (_url: string) => void;
    onAuditRequest: (_url: string) => void;
  }
) {
  await page.route(/\/api\/v1\/asset-topology\/assets/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [],
        meta: { request_id: 'req-assets' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });

  await page.route(/\/api\/v1\/fleet\/agents/, async (route) => {
    const p = new URL(route.request().url()).pathname;
    if (p === '/api/v1/fleet/agents/summary') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            generated_at: '2026-12-11T12:00:00Z',
            lifecycle: {
              total_agents: 1,
              active_nodes: 1,
              recently_enrolled_24h: 1,
              by_trust_status: { ACTIVE: 1, REVOKED: 0 },
            },
            connectivity: {
              by_status: { ONLINE: 1, OFFLINE: 0 },
              online_rate: 1,
              stale_24h: 0,
            },
            configuration: {
              by_state: {
                CONVERGED: 1,
                PENDING: 0,
                ERROR: 0,
                UNASSIGNED: 0,
              },
            },
          },
          meta: { request_id: 'req-sum' },
        }),
      });
      return;
    }
    if (p.endsWith('/runtime')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: AGENT_1,
            live: true,
            os: 'linux',
            env: 'prod',
            host_tags: {},
            configured_env_keys: ['OTEL_GATEWAY_ENDPOINT', 'REDIS_PASSWORD'],
            advertised_capabilities: ['ReportsHealth'],
            available_components: { complete: true, items: [] },
          },
          meta: { request_id: 'req-rt' },
        }),
      });
      return;
    }
    if (p.endsWith('/assignment')) {
      await route.fulfill({ status: 404, body: JSON.stringify({ status: 404 }) });
      return;
    }
    if (p.endsWith('/diagnostics')) {
      opts.onDiagnosticsRequest(route.request().url());
      if (opts.isConflictMode()) {
        await route.fulfill({
          status: 409,
          contentType: 'application/problem+json',
          body: JSON.stringify({
            type: 'about:blank',
            title: 'Conflict',
            status: 409,
            detail: 'agent does not support snapshot custom capability',
            code: 'FLEET_CONFLICT',
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            agent_id: AGENT_1,
            overall_healthy: true,
            start_time_unix_nano: '1765440000000000000',
            captured_at: '2026-12-11T12:00:00Z',
            truncated: true,
            redacted: true,
            components_health: [
              {
                component_id: 'otlp_http',
                kind: 'exporter',
                pipeline: 'metrics',
                status: 'Healthy',
                healthy: true,
                status_time_unix_nano: '1765443600000000000',
              },
              {
                component_id: 'host_metrics',
                kind: 'receiver',
                pipeline: 'metrics',
                status: 'Degraded',
                healthy: false,
                last_error: 'permission denied reading /proc/stat',
                status_time_unix_nano: '1765443600000000000',
              },
            ],
            error_logs: [
              '2026-12-11T11:59:00Z ERROR host_metrics permission denied reading /proc/stat',
              '2026-12-11T11:59:05Z WARN otlp_http retrying batch export',
            ],
          },
          meta: { request_id: 'req-diag' },
        }),
      });
      return;
    }
    if (p.endsWith('/audit-events')) {
      opts.onAuditRequest(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              event_id: 'evt-agent-01',
              event_type: 'audit.fact',
              event_schema_version: 2,
              occurred_at: '2026-12-11T11:50:00Z',
              recorded_at: '2026-12-11T11:50:01Z',
              actor: { type: 'user', id: ADMIN_USER_ID },
              action: 'fleet.assignment.updated',
              resource: { type: 'fleet.agent', id: AGENT_1 },
              changes: [
                { field: 'desired_revision_id', before: 'rev-old', after: REV_A },
              ],
              context: { request_id: 'req-agent-audit-01' },
            },
          ],
          meta: { request_id: 'req-agent-audit' },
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
            node: { id: 'node-1', name: 'linux-diag-01' },
            asset_association: null,
          },
          meta: { request_id: 'req-agent' },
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
            agent_id: AGENT_1,
            trust_status: 'ACTIVE',
            node: { id: 'node-1', name: 'linux-diag-01' },
            asset_association: null,
          },
        ],
        meta: { request_id: 'req-agents' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });
}
