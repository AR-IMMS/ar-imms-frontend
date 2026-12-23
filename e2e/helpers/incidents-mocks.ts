import type { Page } from '@playwright/test';
import type { IamPermissionCode, IamRoleCode } from '@/types/iam';
import type {
  IncidentDetail,
  IncidentSummary,
  IncidentTicketDraft,
  NormalizedAlert,
} from '@/types/incident';
import type { MaintenanceActivity } from '@/types/maintenance';
import type {
  AssetGraphSnapshot,
  BlastRadiusResult,
  GraphEdge,
  GraphNode,
} from '@/types/asset-graph';

export const OPERATOR_USER_ID = '00000000-0000-4000-8000-000000000010';
export const ASSET_UUID_SRV01 = '11111111-1111-4111-8111-111111111101';

export const FULL_INCIDENT_PERMISSIONS: IamPermissionCode[] = [
  'incident:read',
  'incident:manage',
  'incident:investigate',
  'monitoring:read',
  'monitoring:manage',
  'maintenance:read',
  'maintenance:manage',
  'maintenance:execute',
  'maintenance:verify',
  'asset:read',
  'asset:manage',
  'ticket:read',
  'ticket:create',
  'ticket:manage',
  'ticket:work',
];

export const READONLY_TECH_PERMISSIONS: IamPermissionCode[] = [
  'incident:read',
  'monitoring:read',
  'maintenance:read',
  'maintenance:execute',
  'asset:read',
  'ticket:read',
];

export interface IncidentMockState {
  role: IamRoleCode;
  permissions: IamPermissionCode[];
  injectIncidentsError: number | null;
  injectMaintenanceError: number | null;
  incidents: Record<string, IncidentDetail>;
  alerts: NormalizedAlert[];
  maintenance: Record<string, MaintenanceActivity>;
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
  lastDraft: IncidentTicketDraft | null;
}

export function createInitialIncidentMockState(): IncidentMockState {
  const alerts: NormalizedAlert[] = [
    {
      alert_id: 'alt_01J9M0K201',
      fingerprint: 'fp_9b2f4e81a03c',
      rule_uid: 'edge_worker_oom_anomaly',
      signal_class: 'anomaly',
      asset_ref: 'workload:srv-win-01:edge-worker',
      link_status: 'LINKED',
      incident_id: 'inc_01J9M0K2A1',
      severity: 'CRITICAL',
      status: 'firing',
      starts_at: '2026-12-12T09:58:00Z',
      ends_at: null,
      last_seen_at: '2026-12-12T10:12:00Z',
      occurrence_count: 4,
      labels: {
        host: 'srv-win-01',
        service: 'edge-worker',
        room: 'room-srv-a',
        detector: 'robust_zscore',
      },
    },
    {
      alert_id: 'alt_01J9M0K202',
      fingerprint: 'fp_4a1c7d92e51b',
      rule_uid: 'http_server_p99_latency_high',
      signal_class: 'trace',
      asset_ref: 'workload:srv-win-01:edge-worker',
      link_status: 'LINKED',
      incident_id: 'inc_01J9M0K2A1',
      severity: 'HIGH',
      status: 'firing',
      starts_at: '2026-12-12T09:59:30Z',
      ends_at: null,
      last_seen_at: '2026-12-12T10:12:10Z',
      occurrence_count: 2,
      labels: {
        service: 'edge-worker',
        span_kind: 'SERVER',
        threshold_ms: '850',
      },
    },
    {
      alert_id: 'alt_01J9M0K203',
      fingerprint: 'fp_8f3e1b20c99a',
      rule_uid: 'edge_probe_http_down',
      signal_class: 'availability',
      asset_ref: 'asset:srv-win-01',
      link_status: 'LINKED',
      incident_id: 'inc_01J9M0K2A1',
      severity: 'MEDIUM',
      status: 'firing',
      starts_at: '2026-12-12T10:01:00Z',
      ends_at: null,
      last_seen_at: '2026-12-12T10:11:45Z',
      occurrence_count: 3,
      labels: { probe: 'http_2xx', target: 'srv-win-01:8080' },
    },
    {
      alert_id: 'alt_01J9M0L504',
      fingerprint: 'fp_unres_7721aa',
      rule_uid: 'external_pdu_temp_spike',
      signal_class: 'metric',
      asset_ref: null,
      link_status: 'UNRESOLVED',
      incident_id: null,
      severity: 'HIGH',
      status: 'firing',
      starts_at: '2026-12-12T10:04:00Z',
      ends_at: null,
      last_seen_at: '2026-12-12T10:12:00Z',
      occurrence_count: 1,
      labels: { source_label: 'pdu-unmapped-09', sensor: 'ambient_c' },
    },
  ];

  const inc1: IncidentDetail = {
    incident_id: 'inc_01J9M0K2A1',
    title: 'edge-worker OOMKill & p99 latency spike on srv-win-01',
    status: 'CANDIDATE',
    severity: 'HIGH',
    derived_severity: 'HIGH',
    site_id: 'HCMC-DC1',
    room_id: 'SRV-ROOM-A',
    root_asset_ref: 'workload:srv-win-01:edge-worker',
    asset_refs: [
      'workload:srv-win-01:edge-worker',
      'asset:srv-win-01',
      'rack:rack-a1',
    ],
    alert_count: 3,
    recovery_observed: false,
    ticket_id: null,
    opened_at: '2026-12-12T09:58:00Z',
    updated_at: '2026-12-12T10:12:10Z',
    alerts: alerts.slice(0, 3),
    blast_radius_asset_refs: [
      'workload:srv-win-01:edge-worker',
      'asset:srv-win-01',
      'rack:rack-a1',
      'pdu:pdu-a1',
    ],
    investigations: [
      {
        investigation_id: 'inv_01J9M0K9R1',
        model: 'gemini-2.5-pro-sre',
        graph_version: 'a94f3c2d81e04b729c1130fe',
        status: 'degraded',
        snapshot_id: 'snap_01J9M0K9Z1',
        onset_at: '2026-12-12T09:57:00Z',
        summary:
          'Memory pressure in edge-worker preceded HTTP 502 probe failures while PDU telemetry remained stale.',
        rag_abstained: true,
        abstain_reason:
          'Top runbook similarity fell below the grounded threshold (0.61 < 0.72).',
        timeline: [
          {
            asset_ref: 'workload:srv-win-01:edge-worker',
            signal_type: 'metric',
            signal_name: 'container_memory_working_set_bytes',
            onset_at: '2026-12-12T09:57:10Z',
            score: 0.94,
            deviation: '+410 MB/min over 5m baseline',
          },
        ],
        citations: [
          {
            doc_id: 'doc_oom_01',
            title: 'Edge Worker OOM Recovery Playbook',
            source_uri: 'runbooks/oom-recovery.md',
            score: 0.61,
          },
        ],
        worklog_draft: 'Investigated edge-worker OOM burst on srv-win-01.',
        release_id: 'v1.6.0',
        generated_at: '2026-12-12T10:05:30Z',
        missing_data: [
          {
            asset_ref: 'pdu:pdu-a1',
            signal: 'power_draw_watts',
            status: 'stale',
            staleness_s: 142,
          },
        ],
        hypotheses: [
          {
            root_asset_ref: 'workload:srv-win-01:edge-worker',
            confidence: 0.89,
            summary:
              'Heap memory growth (+410 MB/min) in edge-worker preceded HTTP 502 probe failures and container OOM termination.',
            evidence_refs: [
              'prom:container_memory_working_set_bytes',
              'loki:tmpl_88f12c90e1a2',
              'tempo:trace_4bf92f35',
            ],
          },
          {
            root_asset_ref: 'asset:srv-win-01',
            confidence: 0.54,
            summary:
              'Host swap pressure elevated on srv-win-01; secondary effect likely triggered by workload memory leak.',
            evidence_refs: ['prom:node_memory_MemAvailable_bytes'],
          },
        ],
        checklist_draft: [
          {
            step_id: 'chk-1',
            title: 'Verify srv-win-01 physical host LED & QR identity on Rack A1',
            runbook_ref: 'runbooks/node-qr-verify.md',
            risk: 'LOW',
          },
          {
            step_id: 'chk-2',
            title: 'Raise edge-worker container memory limit to 2Gi & capture heap dump',
            runbook_ref: 'runbooks/oom-recovery.md',
            risk: 'MEDIUM',
          },
          {
            step_id: 'chk-3',
            title: 'Perform controlled service restart of edge-worker workload',
            runbook_ref: 'runbooks/workload-restart.md',
            risk: 'HIGH',
          },
        ],
        cost: {
          tool_calls: 7,
          prompt_tokens: 4180,
          completion_tokens: 920,
          wall_clock_ms: 14200,
        },
      },
    ],
    investigation_runs: [
      {
        investigation_id: 'inv_01J9M0K9R1',
        status: 'COMPLETED',
        requested_at: '2026-12-12T10:05:15Z',
        completed_at: '2026-12-12T10:05:30Z',
        failure_code: null,
      },
    ],
    last_alert_at: '2026-12-12T10:12:10Z',
    maintenance_activity_ids: ['maint_01J9M0P5X1'],
  };

  const inc2: IncidentDetail = {
    incident_id: 'inc_01J9M0J8B4',
    title: 'PostgreSQL connection pool exhaustion impacting dispatch-api',
    status: 'INVESTIGATING',
    severity: 'CRITICAL',
    derived_severity: 'HIGH',
    site_id: 'HCMC-DC1',
    room_id: 'SRV-ROOM-A',
    root_asset_ref: 'workload:srv-db-01:postgres',
    asset_refs: ['workload:srv-db-01:postgres', 'asset:srv-db-01'],
    alert_count: 2,
    recovery_observed: false,
    ticket_id: 1042,
    opened_at: '2026-12-12T09:30:00Z',
    updated_at: '2026-12-12T10:10:00Z',
    alerts: [],
    blast_radius_asset_refs: ['workload:srv-db-01:postgres', 'asset:srv-db-01'],
    investigations: [],
    investigation_runs: [
      {
        investigation_id: 'inv_01J9M0FAIL1',
        status: 'FAILED',
        requested_at: '2026-12-12T09:31:00Z',
        completed_at: '2026-12-12T09:32:00Z',
        failure_code: 'UPSTREAM_TIMEOUT',
      },
    ],
    maintenance_activity_ids: ['maint_01J9M0P5X1'],
  };

  const inc3: IncidentDetail = {
    incident_id: 'inc_01J9M0H3C9',
    title: 'Core switch uplink packet loss in Server Room B',
    status: 'VERIFYING',
    severity: 'MEDIUM',
    derived_severity: 'MEDIUM',
    site_id: 'HAN-DC2',
    room_id: 'SRV-ROOM-B',
    root_asset_ref: 'asset:sw-core-02',
    asset_refs: ['asset:sw-core-02'],
    alert_count: 1,
    recovery_observed: true,
    ticket_id: 1039,
    opened_at: '2026-12-12T08:10:00Z',
    updated_at: '2026-12-12T10:09:00Z',
    alerts: [],
    blast_radius_asset_refs: ['asset:sw-core-02'],
    investigations: [],
    maintenance_activity_ids: ['maint_01J9M0N1Y7'],
  };

  const maint1: MaintenanceActivity = {
    activity_id: 'maint_01J9M0P5X1',
    ticket_id: 1042,
    incident_id: 'inc_01J9M0J8B4',
    title: 'Increase PgBouncer pool limit & audit idle transactions',
    description: 'Raise max_client_conn safely with rollback plan ready.',
    status: 'IN_PROGRESS',
    outcome: null,
    outcome_note: null,
    abort_reason: null,
    cancel_reason: null,
    asset_ids: [ASSET_UUID_SRV01],
    requires_asset_lock: true,
    assigned_to: OPERATOR_USER_ID,
    created_by: 'sre-operator',
    started_by: 'field-tech',
    completed_by: null,
    steps: [
      {
        step_id: 'step-1',
        title: 'Inspect active PgBouncer client connections',
        runbook_ref: 'runbooks/pg-pool-tuning.md',
        status: 'COMPLETED',
        note: 'Observed 198/200 active pool slots saturated by legacy workers.',
        recorded_by: 'field-tech',
        recorded_at: '2026-12-12T10:05:00Z',
      },
      {
        step_id: 'step-2',
        title: 'Apply updated max_client_conn config & verify latency drop',
        runbook_ref: 'runbooks/pg-pool-tuning.md',
        status: 'PENDING',
        note: null,
        recorded_by: null,
        recorded_at: null,
      },
    ],
    created_at: '2026-12-12T09:42:00Z',
    started_at: '2026-12-12T09:50:00Z',
    completed_at: null,
    updated_at: '2026-12-12T10:08:00Z',
  };

  const maint2: MaintenanceActivity = {
    activity_id: 'maint_01J9M0N1Y7',
    ticket_id: 1039,
    incident_id: 'inc_01J9M0H3C9',
    title: 'Reseat SFP+ fiber transceiver on sw-core-02 uplink-1',
    description: null,
    status: 'COMPLETED',
    outcome: 'RESOLVED_CONFIRMED',
    outcome_note: 'Packet drops cleared to 0% after reseat.',
    abort_reason: null,
    cancel_reason: null,
    asset_ids: [ASSET_UUID_SRV01],
    requires_asset_lock: false,
    assigned_to: null,
    created_by: 'sre-operator',
    started_by: 'field-tech',
    completed_by: 'field-tech',
    steps: [
      {
        step_id: 'step-1',
        title: 'Verify optical Rx/Tx signal level after reseat',
        runbook_ref: 'runbooks/sfp-replace.md',
        status: 'COMPLETED',
        note: 'Packet drops cleared to 0%.',
        recorded_by: 'field-tech',
        recorded_at: '2026-12-12T10:00:00Z',
      },
    ],
    created_at: '2026-12-12T08:30:00Z',
    started_at: '2026-12-12T09:00:00Z',
    completed_at: '2026-12-12T10:02:00Z',
    updated_at: '2026-12-12T10:02:00Z',
  };

  const graphNodes: GraphNode[] = [
    {
      asset_ref: 'workload:srv-win-01:edge-worker',
      kind: 'WORKLOAD',
      name: 'edge-worker',
      site_id: 'HCMC-DC1',
      room_id: 'SRV-ROOM-A',
      rack_id: 'rack-a1',
      hostname: 'srv-win-01',
      agent_id: 'agt-win-01',
      lifecycle_state: 'ACTIVE',
    },
    {
      asset_ref: 'asset:srv-win-01',
      kind: 'NODE',
      name: 'srv-win-01',
      site_id: 'HCMC-DC1',
      room_id: 'SRV-ROOM-A',
      rack_id: 'rack-a1',
      asset_id: ASSET_UUID_SRV01,
      agent_id: 'agt-win-01',
      hostname: 'srv-win-01.lab.local',
      lifecycle_state: 'ACTIVE',
    },
    {
      asset_ref: 'rack:rack-a1',
      kind: 'RACK',
      name: 'Rack A1',
      site_id: 'HCMC-DC1',
      room_id: 'SRV-ROOM-A',
      rack_id: 'rack-a1',
      lifecycle_state: 'ACTIVE',
    },
    {
      asset_ref: 'pdu:pdu-a1',
      kind: 'PDU',
      name: 'PDU A1-Primary',
      site_id: 'HCMC-DC1',
      room_id: 'SRV-ROOM-A',
      lifecycle_state: 'ACTIVE',
    },
    {
      asset_ref: 'workload:srv-db-01:postgres',
      kind: 'WORKLOAD',
      name: 'postgres-primary',
      site_id: 'HCMC-DC1',
      room_id: 'SRV-ROOM-A',
      hostname: 'srv-db-01',
      lifecycle_state: 'ACTIVE',
    },
  ];

  const graphEdges: GraphEdge[] = [
    {
      edge_id: 'edge-1',
      src_asset_ref: 'workload:srv-win-01:edge-worker',
      dst_asset_ref: 'asset:srv-win-01',
      kind: 'runs_on',
      weight: 1.0,
      evidence: 'observed',
      relation_id: null,
    },
    {
      edge_id: 'edge-2',
      src_asset_ref: 'rack:rack-a1',
      dst_asset_ref: 'asset:srv-win-01',
      kind: 'contains',
      weight: 1.0,
      evidence: 'declared',
      relation_id: null,
    },
    {
      edge_id: 'edge-3',
      src_asset_ref: 'asset:srv-win-01',
      dst_asset_ref: 'pdu:pdu-a1',
      kind: 'powered_by',
      weight: 1.0,
      evidence: 'declared',
      relation_id: 'rel_pdu_01',
    },
    {
      edge_id: 'edge-4',
      src_asset_ref: 'workload:srv-win-01:edge-worker',
      dst_asset_ref: 'workload:srv-db-01:postgres',
      kind: 'depends_on',
      weight: 0.9,
      evidence: 'observed',
      relation_id: null,
    },
  ];

  return {
    role: 'OPERATOR',
    permissions: [...FULL_INCIDENT_PERMISSIONS],
    injectIncidentsError: null,
    injectMaintenanceError: null,
    incidents: {
      [inc1.incident_id]: inc1,
      [inc2.incident_id]: inc2,
      [inc3.incident_id]: inc3,
    },
    alerts,
    maintenance: {
      [maint1.activity_id]: maint1,
      [maint2.activity_id]: maint2,
    },
    graphNodes,
    graphEdges,
    lastDraft: null,
  };
}

function toSummary(detail: IncidentDetail): IncidentSummary {
  return {
    incident_id: detail.incident_id,
    title: detail.title,
    status: detail.status,
    severity: detail.severity,
    derived_severity: detail.derived_severity,
    site_id: detail.site_id,
    room_id: detail.room_id,
    root_asset_ref: detail.root_asset_ref,
    asset_refs: detail.asset_refs,
    alert_count: detail.alert_count,
    recovery_observed: detail.recovery_observed,
    ticket_id: detail.ticket_id,
    opened_at: detail.opened_at,
    updated_at: detail.updated_at,
  };
}

export async function installIncidentMocks(
  page: Page,
  state: IncidentMockState
) {
  await page.route('**/api/v1/auth/login', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          access_token: 'mock-incident-token',
          refresh_token: 'mock-refresh-token',
          token_type: 'Bearer',
          expires_in: 900,
          refresh_expires_at: '2027-01-01T00:00:00Z',
          must_change_password: false,
        },
        meta: { request_id: 'req-login' },
      }),
    });
  });

  await page.route('**/api/v1/auth/refresh', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          access_token: 'mock-incident-token',
          refresh_token: 'mock-refresh-token',
          token_type: 'Bearer',
          expires_in: 900,
          refresh_expires_at: '2027-01-01T00:00:00Z',
          must_change_password: false,
        },
        meta: { request_id: 'req-refresh' },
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
          user_id: OPERATOR_USER_ID,
          username: state.role === 'OPERATOR' ? 'sre-operator' : 'field-tech',
          email: 'operator@example.test',
          display_name: state.role === 'OPERATOR' ? 'SRE Operator' : 'Field Tech',
          role: state.role,
          additional_permissions: [],
          effective_permissions: state.permissions,
          status: 'ACTIVE',
          must_change_password: false,
          presence_status: 'ONLINE',
          presence_preference: 'AUTOMATIC',
        },
        meta: { request_id: 'req-me' },
      }),
    });
  });

  await page.route('**/api/v1/asset-topology/**', async (route) => {
    const url = new URL(route.request().url());
    if (/\/api\/v1\/asset-topology\/assets\/[^/]+$/.test(url.pathname)) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            id: ASSET_UUID_SRV01,
            name: 'srv-win-01',
            asset_type: 'NODE',
            lifecycle_state: 'ACTIVE',
          },
          meta: { request_id: 'req-asset-single' },
        }),
      });
      return;
    }
    if (url.pathname.endsWith('/data-centers/default')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: { id: 'dc-default', name: 'VN Core DC' },
          meta: { request_id: 'req-dc' },
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [
          { id: 'HCMC-DC1', name: 'Ho Chi Minh DC1', data_center_id: 'dc-default' },
          { id: 'HAN-DC2', name: 'Hanoi DC2', data_center_id: 'dc-default' },
        ],
        meta: { request_id: 'req-sites' },
      }),
    });
  });

  await page.addInitScript(() => {
    const origFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      if (url.includes('/api/v1/incidents/stream')) {
        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            const payload =
              'id: evt_01\n' +
              'event: heartbeat\n' +
              'data: {"ts":"2026-12-12T10:12:00Z"}\n\n' +
              'id: evt_02\n' +
              'event: incident.investigation_ready\n' +
              'data: {"event_id":"evt_02","incident_id":"inc_01J9M0K2A1","investigation_id":"inv_01J9M0K9R1","status":"INVESTIGATING","severity":"HIGH","occurred_at":"2026-12-12T10:12:00Z"}\n\n';
            controller.enqueue(encoder.encode(payload));
            init?.signal?.addEventListener('abort', () => {
              try {
                controller.close();
              } catch {
                // already closed
              }
            });
          },
        });
        return Promise.resolve(
          new Response(stream, {
            status: 200,
            headers: { 'Content-Type': 'text/event-stream' },
          })
        );
      }
      return origFetch(input, init);
    };
  });

  await page.route(/\/api\/v1\/incidents\/stream(?:\?.*)?$/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      body: '',
    });
  });

  await page.route(/\/api\/v1\/incidents(?:\/.*)?(?:\?.*)?$/, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    const method = req.method();

    if (pathname === '/api/v1/incidents' && method === 'GET') {
      if (state.injectIncidentsError) {
        const status = state.injectIncidentsError;
        state.injectIncidentsError = null;
        await route.fulfill({
          status,
          contentType: 'application/problem+json',
          body: JSON.stringify({
            type: 'about:blank',
            title: 'Service Unavailable',
            status,
            detail: 'Restate incident orchestrator unavailable during test fault.',
            instance: pathname,
            code: 'SERVICE_UNAVAILABLE',
            request_id: 'req-err',
          }),
        });
        return;
      }

      const statusParam = url.searchParams.get('status');
      const severityParam = url.searchParams.get('severity');
      const siteParam = url.searchParams.get('site_id');
      const assetParam = url.searchParams.get('asset_ref');

      const items = Object.values(state.incidents)
        .filter((item) => (!statusParam ? true : item.status === statusParam))
        .filter((item) => (!severityParam ? true : item.severity === severityParam))
        .filter((item) => (!siteParam ? true : item.site_id === siteParam))
        .filter((item) =>
          !assetParam ? true : item.asset_refs.includes(assetParam)
        )
        .map(toSummary);

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: items,
          meta: { request_id: 'req-inc-list' },
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }

    const parts = pathname.replace('/api/v1/incidents/', '').split('/');
    const incId = decodeURIComponent(parts[0] ?? '');
    const action = parts[1];
    const target = state.incidents[incId];

    if (!target) {
      await route.fulfill({
        status: 404,
        contentType: 'application/problem+json',
        body: JSON.stringify({
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'Incident not found.',
          instance: pathname,
          code: 'RESOURCE_NOT_FOUND',
          request_id: 'req-404',
        }),
      });
      return;
    }

    if (!action && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: target, meta: { request_id: 'req-inc' } }),
      });
      return;
    }

    const body = req.postDataJSON() as Record<string, unknown> | null;
    if (action === 'confirm' && method === 'POST') {
      target.status = 'INVESTIGATING';
    } else if (action === 'dismiss' && method === 'POST') {
      target.status = 'DISMISSED';
    } else if (action === 'severity' && method === 'PATCH') {
      target.severity = String(body?.severity ?? target.severity) as IncidentDetail['severity'];
      target.severity_overridden = true;
    } else if (action === 'investigate' && method === 'POST') {
      const nextRunId = `inv_retry_${(target.investigation_runs?.length ?? 0) + 1}`;
      target.status = 'INVESTIGATING';
      target.investigation_runs = [
        ...(target.investigation_runs ?? []),
        {
          investigation_id: nextRunId,
          status: 'REQUESTED',
          requested_at: new Date().toISOString(),
          completed_at: null,
          failure_code: null,
        },
      ];
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({ data: target, meta: { request_id: 'req-inv-retry' } }),
      });
      return;
    } else if (action === 'feedback' && method === 'POST') {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            incident_id: incId,
            investigation_id: (body?.investigation_id as string | null) ?? null,
            label: String(body?.label ?? 'accurate'),
            verified_by_engineer: Boolean(body?.verified_by_engineer),
            submitted_at: new Date().toISOString(),
            event_id: 'evt_feedback_01',
          },
          meta: { request_id: 'req-feedback' },
        }),
      });
      return;
    } else if (action === 'ticket-draft' && method === 'POST') {
      const draft: IncidentTicketDraft = {
        draft_id: 'draft_01J9M0Z888',
        revision: '1',
        incident_id: incId,
        title: String(body?.title ?? target.title),
        description: String(body?.description ?? ''),
        asset_ids: Array.isArray(body?.asset_ids)
          ? (body.asset_ids as string[])
          : target.asset_refs,
        created_at: new Date().toISOString(),
      };
      state.lastDraft = draft;
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ data: draft, meta: { request_id: 'req-draft' } }),
      });
      return;
    } else if (action === 'resolve' && method === 'POST') {
      target.status = 'RESOLVED';
    } else if (action === 'close' && method === 'POST') {
      target.status = 'CLOSED';
    }
    target.updated_at = new Date().toISOString();

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: target, meta: { request_id: 'req-mut' } }),
    });
  });

  await page.route(
    /\/api\/v1\/monitoring\/alerts(?:\/.*)?(?:\?.*)?$/,
    async (route) => {
    const url = new URL(route.request().url());
    const statusParam = url.searchParams.get('status');
    const linkParam = url.searchParams.get('link_status');
    const classParam = url.searchParams.get('signal_class');
    const incParam = url.searchParams.get('incident_id');

    const data = state.alerts
      .filter((a) => (!statusParam ? true : a.status === statusParam))
      .filter((a) => (!linkParam ? true : a.link_status === linkParam))
      .filter((a) => (!classParam ? true : a.signal_class === classParam))
      .filter((a) => (!incParam ? true : a.incident_id === incParam));

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data,
        meta: { request_id: 'req-alerts' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });

  await page.route(
    /\/api\/v1\/asset-graph(?:\/.*)?(?:\?.*)?$/,
    async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    const method = req.method();

    if (pathname === '/api/v1/asset-graph' && method === 'GET') {
      const snapshot: AssetGraphSnapshot = {
        graph_version: 'a94f3c2d81e04b729c1130fe',
        generated_at: '2026-12-12T10:05:00Z',
        nodes: state.graphNodes,
        edges: state.graphEdges,
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: snapshot,
          meta: { request_id: 'req-graph' },
        }),
      });
      return;
    }

    if (pathname.endsWith('/blast-radius') && method === 'GET') {
      const rawRef = decodeURIComponent(
        pathname
          .replace('/api/v1/asset-graph/assets/', '')
          .replace('/blast-radius', '')
      );
      const depth = Number(url.searchParams.get('depth') ?? '2');
      const rootNode =
        state.graphNodes.find((n) => n.asset_ref === rawRef) ??
        state.graphNodes[0];

      const impacted = state.graphNodes
        .map((node, idx) => ({
          node,
          hop_distance: node.asset_ref === rootNode.asset_ref ? 0 : Math.min(3, idx),
        }))
        .filter((item) => item.hop_distance <= depth);

      const result: BlastRadiusResult = {
        root_asset_ref: rootNode.asset_ref,
        graph_version: 'a94f3c2d81e04b729c1130fe',
        depth,
        impacted_nodes: impacted,
        edges: state.graphEdges,
      };

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: result, meta: { request_id: 'req-br' } }),
      });
      return;
    }

    if (pathname === '/api/v1/asset-graph/relations' && method === 'POST') {
      const body = req.postDataJSON() as {
        src_asset_ref: string;
        dst_asset_ref: string;
        kind: GraphEdge['kind'];
        weight?: number;
      };
      const newEdge: GraphEdge = {
        edge_id: `edge_${Date.now()}`,
        src_asset_ref: body.src_asset_ref,
        dst_asset_ref: body.dst_asset_ref,
        kind: body.kind,
        weight: body.weight ?? 1.0,
        evidence: 'declared',
        relation_id: `rel_${Date.now()}`,
      };
      state.graphEdges.push(newEdge);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ data: newEdge, meta: { request_id: 'req-rel' } }),
      });
      return;
    }

    if (
      pathname.startsWith('/api/v1/asset-graph/relations/') &&
      method === 'DELETE'
    ) {
      const relId = decodeURIComponent(
        pathname.replace('/api/v1/asset-graph/relations/', '')
      );
      state.graphEdges = state.graphEdges.filter(
        (edge) => edge.relation_id !== relId
      );
      await route.fulfill({ status: 204 });
      return;
    }

    await route.fulfill({ status: 404 });
  });

  await page.route(
    /\/api\/v1\/maintenance-activities(?:\/.*)?(?:\?.*)?$/,
    async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    const method = req.method();

    if (pathname === '/api/v1/maintenance-activities' && method === 'GET') {
      if (state.injectMaintenanceError) {
        const status = state.injectMaintenanceError;
        await route.fulfill({
          status,
          contentType: 'application/problem+json',
          body: JSON.stringify({
            type: 'about:blank',
            title: status === 501 ? 'Not Implemented' : 'Not Found',
            status,
            detail: 'Maintenance Activities controller not yet implemented (ISSUE-B3-05).',
            instance: pathname,
            code: status === 501 ? 'NOT_IMPLEMENTED' : 'RESOURCE_NOT_FOUND',
            request_id: 'req-maint-unimpl',
          }),
        });
        return;
      }
      const statusParam = url.searchParams.get('status');
      const incParam = url.searchParams.get('incident_id');
      const ticketParam = url.searchParams.get('ticket_id');
      const assetParam = url.searchParams.get('asset_id');
      const items = Object.values(state.maintenance)
        .filter((a) => (!statusParam ? true : a.status === statusParam))
        .filter((a) => (!incParam ? true : a.incident_id === incParam))
        .filter((a) =>
          !ticketParam ? true : a.ticket_id === Number(ticketParam)
        )
        .filter((a) =>
          !assetParam ? true : a.asset_ids.includes(assetParam)
        );
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: items,
          meta: { request_id: 'req-maint-list' },
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }

    if (pathname === '/api/v1/maintenance-activities' && method === 'POST') {
      const body = req.postDataJSON() as {
        ticket_id: number;
        incident_id?: string | null;
        title: string;
        description?: string | null;
        asset_ids?: string[];
        requires_asset_lock?: boolean;
        assigned_to?: string | null;
        steps?: Array<{
          step_id?: string;
          title: string;
          runbook_ref?: string | null;
        }>;
      };
      const actId = `maint_01J9NEW_${Object.keys(state.maintenance).length + 1}`;
      const created: MaintenanceActivity = {
        activity_id: actId,
        ticket_id: body.ticket_id,
        incident_id: body.incident_id ?? null,
        title: body.title,
        description: body.description ?? null,
        status: 'PLANNED',
        outcome: null,
        outcome_note: null,
        abort_reason: null,
        cancel_reason: null,
        asset_ids: body.asset_ids ?? [],
        requires_asset_lock: Boolean(body.requires_asset_lock),
        assigned_to: body.assigned_to ?? null,
        created_by: 'sre-operator',
        started_by: null,
        completed_by: null,
        steps: (body.steps ?? []).map((s, idx) => ({
          step_id: s.step_id || `step-${idx + 1}`,
          title: s.title,
          runbook_ref: s.runbook_ref ?? null,
          status: 'PENDING',
        })),
        created_at: new Date().toISOString(),
        started_at: null,
        completed_at: null,
        updated_at: new Date().toISOString(),
      };
      state.maintenance[actId] = created;
      if (created.incident_id && state.incidents[created.incident_id]) {
        const linked = state.incidents[created.incident_id];
        linked.maintenance_activity_ids.push(actId);
        if (linked.status === 'INVESTIGATING') {
          linked.status = 'REMEDIATING';
        }
      }
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          data: created,
          meta: { request_id: 'req-maint-create' },
        }),
      });
      return;
    }

    const parts = pathname
      .replace('/api/v1/maintenance-activities/', '')
      .split('/');
    const actId = decodeURIComponent(parts[0] ?? '');
    const action = parts[1];
    const activity = state.maintenance[actId];
    if (!activity) {
      await route.fulfill({ status: 404 });
      return;
    }

    if (!action && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: activity,
          meta: { request_id: 'req-maint-detail' },
        }),
      });
      return;
    }

    const body = (req.postDataJSON() ?? {}) as Record<string, unknown>;
    if (action === 'start') {
      activity.status = 'IN_PROGRESS';
      activity.started_by = 'sre-operator';
      activity.started_at = new Date().toISOString();
    } else if (action === 'steps') {
      if (method !== 'PATCH') {
        await route.fulfill({ status: 405 });
        return;
      }
      const stepId = decodeURIComponent(parts[2] ?? '');
      const step = activity.steps.find((s) => s.step_id === stepId);
      if (step) {
        step.status = String(
          body.status ?? 'COMPLETED'
        ) as MaintenanceActivity['steps'][number]['status'];
        if (typeof body.note === 'string' || body.note === null) {
          step.note = body.note;
        }
        step.recorded_by = 'sre-operator';
        step.recorded_at = new Date().toISOString();
      }
    } else if (action === 'complete') {
      activity.status = 'COMPLETED';
      activity.outcome = String(
        body.outcome ?? 'RESOLVED_CONFIRMED'
      ) as MaintenanceActivity['outcome'];
      if (typeof body.outcome_note === 'string' || body.outcome_note === null) {
        activity.outcome_note = body.outcome_note;
      }
      activity.completed_by = 'sre-operator';
      activity.completed_at = new Date().toISOString();
      if (activity.incident_id && state.incidents[activity.incident_id]) {
        state.incidents[activity.incident_id].status = 'VERIFYING';
        state.incidents[activity.incident_id].recovery_observed = true;
      }
    } else if (action === 'abort') {
      activity.status = 'ABORTED';
      if (typeof body.reason === 'string') {
        activity.abort_reason = body.reason;
      }
    } else if (action === 'cancel') {
      activity.status = 'CANCELLED';
      if (typeof body.reason === 'string') {
        activity.cancel_reason = body.reason;
      }
    }
    activity.updated_at = new Date().toISOString();

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: activity,
        meta: { request_id: 'req-maint-mut' },
      }),
    });
  });

  await page.route('**/api/v1/ticket-notifications*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: { unread_count: 0, items: [] },
        meta: { request_id: 'req-tn' },
      }),
    });
  });

  await page.route(/\/api\/v1\/tickets(?:\/.*)?(?:\?.*)?$/, async (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;
    if (pathname.endsWith('/metadata/priorities')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            { id: 1, label: 'Low', color: 'neutral' },
            { id: 2, label: 'Normal', color: 'cyan' },
            { id: 3, label: 'High', color: 'amber' },
            { id: 4, label: 'Urgent', color: 'critical' },
          ],
          meta: { request_id: 'req-prio' },
        }),
      });
      return;
    }
    if (pathname.endsWith('/eligible-users')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              id: OPERATOR_USER_ID,
              username: 'sre-operator',
              display_name: 'SRE Operator',
              role: 'OPERATOR',
              status: 'ACTIVE',
            },
          ],
          meta: { request_id: 'req-eu' },
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }
    if (/\/api\/v1\/tickets\/\d+\/links$/.test(pathname)) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            incident_id: 'inc_01J9M0J8B4',
            asset_ids: [ASSET_UUID_SRV01],
            maintenance_activity_ids: ['maint_01J9M0P5X1'],
          },
          meta: { request_id: 'req-tlinks' },
        }),
      });
      return;
    }
    if (/\/api\/v1\/tickets\/\d+\/articles$/.test(pathname)) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [],
          meta: { request_id: 'req-tarticles' },
          pagination: { type: 'cursor', next_cursor: null },
        }),
      });
      return;
    }
    if (/\/api\/v1\/tickets\/\d+\/evidence/.test(pathname)) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: { upload_available: false, items: [], next_cursor: null },
          meta: { request_id: 'req-tev' },
        }),
      });
      return;
    }
    if (/\/api\/v1\/tickets\/\d+$/.test(pathname)) {
      const id = Number(pathname.split('/').pop());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            ticket_id: id,
            number: `TKT-${id}`,
            title: 'PostgreSQL connection pool exhaustion impacting dispatch-api',
            state_id: 2,
            priority_id: 4,
            created_at: '2026-12-12T09:35:00Z',
            updated_at: '2026-12-12T10:10:00Z',
          },
          meta: { request_id: 'req-tdetail' },
        }),
      });
      return;
    }
    if (pathname.endsWith('/responsibilities') || pathname.includes('/owner')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: { business_owner_user_id: OPERATOR_USER_ID, assignee_user_id: OPERATOR_USER_ID },
          meta: { request_id: 'req-resp' },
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
            ticket_id: 1042,
            number: 'TKT-1042',
            title: 'PostgreSQL connection pool exhaustion impacting dispatch-api',
            state_id: 2,
            priority_id: 4,
            created_at: '2026-12-12T09:35:00Z',
            updated_at: '2026-12-12T10:10:00Z',
          },
        ],
        meta: { request_id: 'req-tlist' },
        pagination: { type: 'cursor', next_cursor: null },
      }),
    });
  });
}

export async function signInWithMock(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email or username').fill('operator@example.test');
  await page.getByRole('textbox', { name: 'Password' }).fill('MockPass!123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
}
