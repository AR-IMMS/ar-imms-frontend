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

const { parseConfigPipelineGraph, extractEnvVarReferences } = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-pipeline-graph-parser.ts'
);
const { tokenizeYamlLine } = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-yaml-highlighter.ts'
);
const {
  extractDeploymentCounts,
  canRollbackDeploymentTarget,
  formatShortDeploymentId,
  formatDeploymentWave,
  formatDeploymentStrategy,
  canResumeDeployment,
  canCancelDeployment,
  computeRolloutProgressSegments,
  toDeploymentSummaryRow,
} = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-deployment-utils.ts'
);
const { FLEET_DEPLOYMENT_STATUS_LABEL, FLEET_SKIP_REASON_LABEL } = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-constants.ts'
);

test('parseConfigPipelineGraph parses canonical and named pipelines with summary details', () => {
  const yaml = `
extensions:
  health_check:
    endpoint: 0.0.0.0:13133
  bearertokenauth:
    token: \${env:OTLP_INGRESS_BEARER_TOKEN}
receivers:
  hostmetrics:
    collection_interval: 30s
    scrapers:
      cpu: {}
  prometheus/node:
    scrape_interval: 15s
  journald:
    units:
      - sshd
      - docker
processors:
  memory_limiter:
    limit_mib: 512
    spike_limit_mib: 128
  resourcedetection:
    detectors:
      - env
      - system
  batch:
    timeout: 1s
exporters:
  otlphttp/default:
    endpoint: \${env:OTLP_ENDPOINT}
connectors:
  spanmetrics: {}
service:
  extensions:
    - health_check
    - bearertokenauth
  pipelines:
    metrics/host:
      receivers: [hostmetrics]
      processors: [memory_limiter, resourcedetection, batch]
      exporters: [otlphttp/default]
    metrics/docker:
      receivers: [prometheus/node]
      processors: [batch]
      exporters: [otlphttp/default]
    logs:
      receivers: [journald]
      processors: [batch]
      exporters: [otlphttp/default]
`;

  const res = parseConfigPipelineGraph(yaml);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.data.pipelinesBySignal.metrics.length, 2);
  assert.equal(res.data.pipelinesBySignal.metrics[0].name, 'metrics/host');
  assert.equal(res.data.pipelinesBySignal.metrics[1].name, 'metrics/docker');
  assert.equal(res.data.pipelinesBySignal.logs.length, 1);
  assert.equal(res.data.pipelinesBySignal.logs[0].name, 'logs');
  assert.equal(res.data.pipelinesBySignal.traces.length, 0);

  assert.deepEqual(res.data.serviceExtensions, [
    'health_check',
    'bearertokenauth',
  ]);
  assert.deepEqual(res.data.declaredConnectors, ['spanmetrics']);

  const hostNode = res.data.nodes.receiver.hostmetrics;
  assert.ok(hostNode);
  assert.ok(hostNode.summaryLines.includes('collection_interval: 30s'));
  assert.match(hostNode.configYaml, /collection_interval: 30s/);

  const memNode = res.data.nodes.processor.memory_limiter;
  assert.ok(memNode);
  assert.ok(memNode.summaryLines.includes('limit_mib: 512 MiB'));

  const rdNode = res.data.nodes.processor.resourcedetection;
  assert.ok(rdNode);
  assert.ok(rdNode.summaryLines.includes('detectors: env, system'));

  const expNode = res.data.nodes.exporter['otlphttp/default'];
  assert.ok(expNode);
  assert.equal(expNode.type, 'otlphttp');
  assert.equal(expNode.id, 'default');
  assert.ok(expNode.summaryLines.includes('endpoint: ${env:OTLP_ENDPOINT}'));
});

test('parseConfigPipelineGraph handles empty and malformed YAML without throwing', () => {
  const emptyRes = parseConfigPipelineGraph('   \n  ');
  assert.equal(emptyRes.ok, false);

  const badRes = parseConfigPipelineGraph('receivers:\n  [unclosed');
  assert.equal(badRes.ok, false);

  const scalarRes = parseConfigPipelineGraph('just a string');
  assert.equal(scalarRes.ok, false);
});

test('extractEnvVarReferences maps env vars to YAML dotted paths', () => {
  const yaml = `
extensions:
  bearertokenauth:
    token: \${env:OTLP_INGRESS_BEARER_TOKEN}
exporters:
  otlphttp/default:
    endpoint: \${env:OTLP_ENDPOINT}
    headers:
      authorization: "Bearer \${env:OTLP_INGRESS_BEARER_TOKEN}"
`;

  const refs = extractEnvVarReferences(yaml);
  assert.deepEqual(refs.OTLP_ENDPOINT, ['exporters.otlphttp/default.endpoint']);
  assert.deepEqual(refs.OTLP_INGRESS_BEARER_TOKEN, [
    'extensions.bearertokenauth.token',
    'exporters.otlphttp/default.headers.authorization',
  ]);
});

test('tokenizeYamlLine highlights comments, keys, env vars, strings, numbers, and booleans', () => {
  const commentTokens = tokenizeYamlLine('  # collector comment');
  assert.equal(commentTokens.at(-1)?.type, 'comment');
  assert.equal(commentTokens.at(-1)?.text, '# collector comment');

  const envTokens = tokenizeYamlLine(
    '    endpoint: "${env:OTLP_ENDPOINT}" # gateway'
  );
  assert.equal(
    envTokens.some((t) => t.type === 'key' && t.text === 'endpoint'),
    true
  );
  assert.equal(
    envTokens.some((t) => t.type === 'env' && t.text === '${env:OTLP_ENDPOINT}'),
    true
  );
  assert.equal(
    envTokens.some((t) => t.type === 'comment' && t.text === '# gateway'),
    true
  );

  const numTokens = tokenizeYamlLine('    limit_mib: 512');
  assert.equal(
    numTokens.some((t) => t.type === 'number' && t.text === '512'),
    true
  );

  const boolTokens = tokenizeYamlLine('    insecure: false');
  assert.equal(
    boolTokens.some((t) => t.type === 'boolean' && t.text === 'false'),
    true
  );
});

test('extractDeploymentCounts and canRollbackDeploymentTarget handle paginated targets V2', () => {
  const counts = extractDeploymentCounts(
    {
      total: 10,
      queued: 2,
      dispatched: 7,
      skipped: 1,
      pending: 1,
      converged: 5,
      error: 1,
    },
    undefined,
    undefined
  );
  assert.equal(counts.total, 10);
  assert.equal(counts.converged, 5);
  assert.equal(counts.error, 1);

  assert.equal(
    canRollbackDeploymentTarget({
      agent_id: 'a1',
      state: 'DISPATCHED',
      can_rollback: true,
    }),
    true
  );
  assert.equal(
    canRollbackDeploymentTarget({
      agent_id: 'a2',
      state: 'DISPATCHED',
      previous_revision_id: 'rev-1',
      can_rollback: false,
    }),
    false
  );
  assert.equal(
    canRollbackDeploymentTarget({
      agent_id: 'a3',
      state: 'DISPATCHED',
      previous_revision_id: 'rev-1',
    }),
    true
  );
});

test('formatDeploymentWave converts 0-based wave to 1-based display with clamping', () => {
  assert.equal(formatDeploymentWave(0, 2), '1/2');
  assert.equal(formatDeploymentWave(1, 2), '2/2');
  assert.equal(formatDeploymentWave(5, 2), '2/2');
  assert.equal(formatDeploymentWave(0, 0), null);
  assert.equal(formatDeploymentWave(undefined, undefined), null);
});

test('formatDeploymentStrategy formats immediate, canary, and rolling strategies', () => {
  assert.equal(formatDeploymentStrategy({ strategy: 'immediate' }), 'Immediate');
  assert.equal(
    formatDeploymentStrategy({ strategy: 'canary', canary_percent: 20 }),
    'Canary (20%)'
  );
  assert.equal(
    formatDeploymentStrategy({ strategy: 'canary', canary_percent: null }),
    'Canary'
  );
  assert.equal(
    formatDeploymentStrategy({
      strategy: 'rolling',
      current_wave: 0,
      total_waves: 3,
    }),
    'Rolling (Wave 1/3)'
  );
});

test('canResumeDeployment and canCancelDeployment enforce lifecycle rules across statuses', () => {
  const allStatuses = [
    'IN_PROGRESS',
    'SCHEDULED',
    'PAUSED',
    'COMPLETED',
    'COMPLETED_WITH_FAILURES',
    'ROLLED_BACK',
    'CANCELLED',
  ];

  const resumable = allStatuses.filter((s) => canResumeDeployment(s));
  assert.deepEqual(resumable, ['PAUSED']);

  const cancellable = allStatuses.filter((s) => canCancelDeployment(s));
  assert.deepEqual(cancellable, ['IN_PROGRESS', 'SCHEDULED', 'PAUSED']);
});

test('computeRolloutProgressSegments handles converged, mixed, errors, zero, and clamping', () => {
  const allOk = computeRolloutProgressSegments({
    total: 5,
    queued: 0,
    dispatched: 5,
    skipped: 0,
    pending: 0,
    converged: 5,
    error: 0,
  });
  assert.equal(allOk.convergedPct, 100);
  assert.equal(allOk.errorPct, 0);
  assert.equal(allOk.skippedPct, 0);
  assert.equal(allOk.inFlightPct, 0);

  const mixed = computeRolloutProgressSegments({
    total: 5,
    queued: 1,
    dispatched: 3,
    skipped: 1,
    pending: 1,
    converged: 2,
    error: 0,
  });
  assert.equal(mixed.inFlight, 2);
  assert.equal(mixed.convergedPct, 40);
  assert.equal(mixed.inFlightPct, 40);
  assert.equal(mixed.skippedPct, 20);
  assert.equal(mixed.errorPct, 0);

  const withErrors = computeRolloutProgressSegments({
    total: 6,
    queued: 1,
    dispatched: 5,
    skipped: 0,
    pending: 0,
    converged: 3,
    error: 2,
  });
  assert.equal(Math.round(withErrors.convergedPct), 50);
  assert.equal(Math.round(withErrors.errorPct * 10) / 10, 33.3);
  assert.equal(Math.round(withErrors.inFlightPct * 10) / 10, 16.7);

  const empty = computeRolloutProgressSegments({
    total: 0,
    queued: 0,
    dispatched: 0,
    skipped: 0,
    pending: 0,
    converged: 0,
    error: 0,
  });
  assert.equal(empty.convergedPct, 0);
  assert.equal(empty.inFlightPct, 0);

  const overflow = computeRolloutProgressSegments({
    total: 4,
    queued: 2,
    dispatched: 4,
    skipped: 2,
    pending: 0,
    converged: 4,
    error: 0,
  });
  const sum =
    overflow.convergedPct +
    overflow.errorPct +
    overflow.skippedPct +
    overflow.inFlightPct;
  assert.equal(Math.round(sum), 100);
});

test('FLEET_DEPLOYMENT_STATUS_LABEL and FLEET_SKIP_REASON_LABEL match rollout contract', () => {
  assert.equal(FLEET_DEPLOYMENT_STATUS_LABEL.IN_PROGRESS, 'Rolling out');
  assert.equal(FLEET_DEPLOYMENT_STATUS_LABEL.SCHEDULED, 'Scheduled');
  assert.equal(FLEET_DEPLOYMENT_STATUS_LABEL.PAUSED, 'Paused');
  assert.equal(FLEET_DEPLOYMENT_STATUS_LABEL.COMPLETED, 'Succeeded');
  assert.equal(
    FLEET_DEPLOYMENT_STATUS_LABEL.COMPLETED_WITH_FAILURES,
    'Completed with errors'
  );
  assert.equal(FLEET_DEPLOYMENT_STATUS_LABEL.ROLLED_BACK, 'Rolled back');
  assert.equal(FLEET_DEPLOYMENT_STATUS_LABEL.CANCELLED, 'Cancelled');
  assert.equal(
    FLEET_SKIP_REASON_LABEL.DEPLOYMENT_CANCELLED,
    'Deployment cancelled'
  );
});

test('formatShortDeploymentId uses trailing 8 characters for distinct table labels', () => {
  assert.equal(
    formatShortDeploymentId('55000000-0000-4000-8000-000000000001'),
    '00000001'
  );
  assert.equal(
    formatShortDeploymentId('  55000000-0000-4000-8000-000000000007  '),
    '00000007'
  );
  assert.equal(formatShortDeploymentId('abc123'), 'abc123');
});

test('toDeploymentSummaryRow preserves rollout metadata fields', () => {
  const row = toDeploymentSummaryRow({
    deployment_id: '55000000-0000-4000-8000-000000000002',
    config_id: '21000000-0000-4000-8000-000000000001',
    revision_id: '22000000-0000-4000-8000-000000000103',
    revision_version: 3,
    status: 'PAUSED',
    strategy: 'canary',
    canary_percent: 20,
    scheduled_at: '2026-12-25T10:00:00Z',
    current_wave: 0,
    total_waves: 2,
    auto_rollback: true,
    paused_reason: 'Error threshold hit',
    summary: { total: 6, queued: 1, dispatched: 5, skipped: 0 },
  });

  assert.equal(row.strategy, 'canary');
  assert.equal(row.canary_percent, 20);
  assert.equal(row.scheduled_at, '2026-12-25T10:00:00Z');
  assert.equal(row.current_wave, 0);
  assert.equal(row.total_waves, 2);
  assert.equal(row.auto_rollback, true);
  assert.equal(row.paused_reason, 'Error threshold hit');
  assert.equal(row.total_targets, 6);
});
