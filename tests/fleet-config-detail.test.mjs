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
const { extractDeploymentCounts, canRollbackDeploymentTarget } = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-deployment-utils.ts'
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
