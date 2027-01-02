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

const {
  isHeartbeatSseEvent,
  parseSseBlock,
  shouldInvalidateAlertsForSseEvent,
} = await import('../src/services/incidents/incident-stream-parser.ts');
const { matchGraphNodeForAsset } = await import(
  '../src/features/web-dashboard/monitoring/lib/asset-graph-host-matcher.ts'
);
const { countCompletedMaintenanceSteps, normalizeMaintenanceAssetIds } =
  await import(
    '../src/features/web-dashboard/incidents/lib/maintenance-helpers.ts'
  );
const { getAllowedIncidentActions } = await import(
  '../src/features/web-dashboard/incidents/lib/incident-constants.ts'
);

test('parseSseBlock parses new investigation lifecycle events and failure metadata', () => {
  const frame = [
    'id: 42',
    'event: incident.investigation_failed',
    'data: {"event_id":"evt_42","incident_id":"inc_1","investigation_id":"inv_9","failure_code":"UPSTREAM_TIMEOUT","previous_status":"OPEN","status":"INVESTIGATING","retry":true,"model":"gemini-2.5-pro-sre","top_root_asset_ref":"asset:srv-01","occurred_at":"2026-12-19T08:00:00Z"}',
  ].join('\n');

  const parsed = parseSseBlock(frame);
  assert.ok(parsed);
  assert.equal(parsed.id, '42');
  assert.equal(parsed.event, 'incident.investigation_failed');
  assert.equal(parsed.event_id, 'evt_42');
  assert.equal(parsed.incident_id, 'inc_1');
  assert.equal(parsed.investigation_id, 'inv_9');
  assert.equal(parsed.failure_code, 'UPSTREAM_TIMEOUT');
  assert.equal(parsed.previous_status, 'OPEN');
  assert.equal(parsed.status, 'INVESTIGATING');
  assert.equal(parsed.retry, true);
  assert.equal(parsed.model, 'gemini-2.5-pro-sre');
  assert.equal(parsed.top_root_asset_ref, 'asset:srv-01');
  assert.equal(parsed.occurred_at, '2026-12-19T08:00:00Z');
  assert.equal(isHeartbeatSseEvent(parsed), false);
});

test('heartbeat SSE events are detected and excluded from alert invalidation', () => {
  const hb = parseSseBlock('id: 99\nevent: heartbeat\ndata: {"ts":"2026-12-19T08:00:25Z"}');
  assert.ok(hb);
  assert.equal(isHeartbeatSseEvent(hb), true);
  assert.equal(shouldInvalidateAlertsForSseEvent(hb.event), false);

  assert.equal(shouldInvalidateAlertsForSseEvent('incident.investigation_requested'), false);
  assert.equal(shouldInvalidateAlertsForSseEvent('incident.investigation_started'), false);
  assert.equal(shouldInvalidateAlertsForSseEvent('incident.investigation_ready'), false);
  assert.equal(shouldInvalidateAlertsForSseEvent('incident.investigation_failed'), false);
  assert.equal(shouldInvalidateAlertsForSseEvent('incident.candidate_created'), true);
  assert.equal(shouldInvalidateAlertsForSseEvent('incident.status_changed'), true);
  assert.equal(shouldInvalidateAlertsForSseEvent('incident.recovery_observed'), true);
});

test('matchGraphNodeForAsset matches by asset_id, falls back to agent_id, and guards invalid inputs', () => {
  assert.equal(matchGraphNodeForAsset(undefined, 'node-1', 'agent-1'), null);
  assert.equal(matchGraphNodeForAsset([], 'node-1', 'agent-1'), null);

  const nodes = [
    {
      asset_ref: 'workload:srv-01:api',
      kind: 'WORKLOAD',
      name: 'api',
      agent_id: 'agent-1',
      hostname: 'srv-01-workload',
    },
    {
      asset_ref: 'asset:srv-01',
      kind: 'NODE',
      name: 'srv-01',
      asset_id: 'node-1',
      agent_id: 'agent-1',
      hostname: 'srv-01.lab.local',
    },
    {
      asset_ref: 'asset:srv-02',
      kind: 'NODE',
      name: 'srv-02',
      asset_id: 'node-2',
      agent_id: 'agent-2',
      hostname: 'srv-02.lab.local',
    },
  ];

  // Exact asset_id match wins
  assert.equal(
    matchGraphNodeForAsset(nodes, 'node-1', 'agent-2')?.asset_ref,
    'asset:srv-01'
  );
  // Fallback by agent_id prefers kind NODE over WORKLOAD
  assert.equal(
    matchGraphNodeForAsset(nodes, 'missing-id', 'agent-1')?.asset_ref,
    'asset:srv-01'
  );
  // No match returns null
  assert.equal(matchGraphNodeForAsset(nodes, 'missing', 'other'), null);
});

test('normalizeMaintenanceAssetIds strips asset: prefix, trims, and deduplicates', () => {
  assert.deepEqual(
    normalizeMaintenanceAssetIds([
      'asset:srv-win-01, rack-a1',
      '  srv-win-01 ',
      'asset: node-2 ',
      '',
    ]),
    ['srv-win-01', 'rack-a1', 'node-2']
  );
  assert.deepEqual(normalizeMaintenanceAssetIds([]), []);
});

test('countCompletedMaintenanceSteps counts only COMPLETED steps', () => {
  assert.equal(countCompletedMaintenanceSteps([]), 0);
  assert.equal(
    countCompletedMaintenanceSteps([
      { status: 'PENDING' },
      { status: 'IN_PROGRESS' },
      { status: 'COMPLETED' },
      { status: 'SKIPPED' },
      { status: 'FAILED' },
      { status: 'COMPLETED' },
    ]),
    2
  );
});

test('getAllowedIncidentActions matches monitoring-incident-v1 lifecycle rules', () => {
  const open = getAllowedIncidentActions('OPEN', true);
  assert.equal(open.canPrepareTicketDraft, true);
  assert.equal(open.canResolve, true);
  assert.equal(open.canRetryInvestigation, true);
  assert.equal(open.canSubmitFeedback, true);

  const investigating = getAllowedIncidentActions('INVESTIGATING', true);
  assert.equal(investigating.canPrepareTicketDraft, true);
  assert.equal(investigating.canResolve, true);
  assert.equal(investigating.canRetryInvestigation, true);
  assert.equal(investigating.canSubmitFeedback, true);

  const remediating = getAllowedIncidentActions('REMEDIATING', true);
  assert.equal(remediating.canPrepareTicketDraft, true);
  assert.equal(remediating.canResolve, true);
  assert.equal(remediating.canRetryInvestigation, false);
  assert.equal(remediating.canSubmitFeedback, true);

  const verifying = getAllowedIncidentActions('VERIFYING', true);
  assert.equal(verifying.canPrepareTicketDraft, false);
  assert.equal(verifying.canResolve, true);
  assert.equal(verifying.canRetryInvestigation, false);
  assert.equal(verifying.canSubmitFeedback, true);

  const candidate = getAllowedIncidentActions('CANDIDATE', true);
  assert.equal(candidate.canResolve, false);
  assert.equal(candidate.canRetryInvestigation, false);
  assert.equal(candidate.canSubmitFeedback, false);

  const dismissed = getAllowedIncidentActions('DISMISSED', true);
  assert.equal(dismissed.canResolve, false);
  assert.equal(dismissed.canRetryInvestigation, false);
  assert.equal(dismissed.canSubmitFeedback, false);

  const readonly = getAllowedIncidentActions('INVESTIGATING', false);
  assert.equal(readonly.canRetryInvestigation, false);
  assert.equal(readonly.canSubmitFeedback, false);
});
