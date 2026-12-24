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
  addGraphNode,
  createEmptyComposerGraph,
  getNodeKey,
  moveProcessorInPipeline,
} = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-composer-graph.ts'
);
const { ensureManagedEgressInGraph, isManagedEgressNode } = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-composer-egress.ts'
);
const {
  checkPlatformCompatibility,
  extractComponentRefsFromGraph,
  extractReferencedEnvVars,
  formatComposerNodeSummaryLines,
  getCatalogDisplayPlatforms,
  sanitizeComposerGraphForApi,
} = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-config-builder-utils.ts'
);

const SAMPLE_CATALOG = [
  {
    kind: 'receiver',
    type: 'host_metrics',
    supported_signals: ['metrics', 'logs'],
    platforms: [],
    json_schema: { type: 'object' },
  },
  {
    kind: 'receiver',
    type: 'journald',
    supported_signals: ['logs'],
    platforms: ['linux'],
    json_schema: { type: 'object' },
  },
  {
    kind: 'receiver',
    type: 'windows_event_log',
    supported_signals: ['logs'],
    platforms: ['windows'],
    json_schema: { type: 'object' },
  },
  {
    kind: 'processor',
    type: 'memory_limiter',
    supported_signals: ['metrics', 'logs', 'traces'],
    platforms: [],
    json_schema: { type: 'object' },
  },
  {
    kind: 'processor',
    type: 'batch',
    supported_signals: ['metrics', 'logs', 'traces'],
    platforms: [],
    json_schema: { type: 'object' },
  },
  {
    kind: 'exporter',
    type: 'otlp_http',
    supported_signals: ['metrics', 'logs', 'traces'],
    platforms: [],
    json_schema: { type: 'object' },
  },
];

test('addGraphNode uses name (never id) for duplicate instances and getNodeKey formats type/name', () => {
  const hostMetrics = SAMPLE_CATALOG[0];
  let graph = {
    ...createEmptyComposerGraph(),
    pipelines: [{ signal: 'metrics', receivers: [], processors: [], exporters: [] }],
  };

  const first = addGraphNode(graph, hostMetrics, 'metrics');
  assert.ok(first);
  assert.equal(first.ref.key, 'host_metrics');
  assert.equal(first.graph.receivers[0].name, undefined);
  assert.equal('id' in first.graph.receivers[0], false);

  const second = addGraphNode(first.graph, hostMetrics, 'metrics');
  assert.ok(second);
  assert.equal(second.ref.key, 'host_metrics/2');
  assert.equal(second.graph.receivers[1].name, '2');
  assert.equal('id' in second.graph.receivers[1], false);
  assert.equal(getNodeKey(second.graph.receivers[1]), 'host_metrics/2');
});

test('ensureManagedEgressInGraph injects otlp_http exporter and bearertokenauth/otlp extension', () => {
  const base = {
    ...createEmptyComposerGraph(),
    receivers: [{ type: 'host_metrics', config: {} }],
    pipelines: [
      { signal: 'metrics', receivers: ['host_metrics'], processors: [], exporters: [] },
    ],
  };

  const next = ensureManagedEgressInGraph(base, 'metrics');
  assert.equal(next.exporters.length, 1);
  assert.equal(next.exporters[0].type, 'otlp_http');
  assert.equal(isManagedEgressNode('exporter', next.exporters[0]), true);
  assert.deepEqual(next.pipelines[0].exporters, ['otlp_http']);
  assert.equal(next.extensions?.length, 1);
  assert.equal(getNodeKey(next.extensions[0]), 'bearertokenauth/otlp');

  // Idempotent on second call
  const twice = ensureManagedEgressInGraph(next, 'metrics');
  assert.equal(twice.exporters.length, 1);
  assert.equal(twice.extensions?.length, 1);
});

test('checkPlatformCompatibility blocks journald on windows and windows_event_log on linux', () => {
  const linuxRefs = [
    { kind: 'receiver', type: 'host_metrics' },
    { kind: 'receiver', type: 'journald' },
  ];
  assert.equal(
    checkPlatformCompatibility(linuxRefs, 'linux', SAMPLE_CATALOG).compatible,
    true
  );
  const winCheck = checkPlatformCompatibility(linuxRefs, 'windows', SAMPLE_CATALOG);
  assert.equal(winCheck.compatible, false);
  assert.equal(winCheck.checkedCount, 2);
  assert.deepEqual(winCheck.incompatible, [
    { kind: 'receiver', type: 'journald', supportedPlatforms: ['linux'] },
  ]);

  const winEventRefs = [{ kind: 'receiver', type: 'windows_event_log' }];
  assert.equal(
    checkPlatformCompatibility(winEventRefs, 'windows', SAMPLE_CATALOG).compatible,
    true
  );
  assert.equal(
    checkPlatformCompatibility(winEventRefs, 'linux', SAMPLE_CATALOG).compatible,
    false
  );
  assert.deepEqual(getCatalogDisplayPlatforms([]), ['linux', 'windows']);
  assert.deepEqual(getCatalogDisplayPlatforms(['linux']), ['linux']);
});

test('moveProcessorInPipeline reorders processors and clamps at bounds', () => {
  const graph = {
    ...createEmptyComposerGraph(),
    processors: [{ type: 'memory_limiter' }, { type: 'batch' }],
    pipelines: [
      {
        signal: 'metrics',
        receivers: ['host_metrics'],
        processors: ['memory_limiter', 'batch'],
        exporters: ['otlp_http'],
      },
    ],
  };

  const movedDown = moveProcessorInPipeline(graph, 'metrics', 'memory_limiter', 'down');
  assert.deepEqual(movedDown.pipelines[0].processors, ['batch', 'memory_limiter']);

  const clampedUp = moveProcessorInPipeline(movedDown, 'metrics', 'batch', 'up');
  assert.deepEqual(clampedUp.pipelines[0].processors, ['batch', 'memory_limiter']);

  const movedUp = moveProcessorInPipeline(movedDown, 'metrics', 'memory_limiter', 'up');
  assert.deepEqual(movedUp.pipelines[0].processors, ['memory_limiter', 'batch']);
});

test('extractReferencedEnvVars, formatComposerNodeSummaryLines, and sanitizeComposerGraphForApi work as expected', () => {
  const vars = extractReferencedEnvVars(
    'endpoint: https://${env:OTEL_GATEWAY_ENDPOINT}\nca_file: ${env:AR_IMMS_OTLP_CA_FILE}\nendpoint2: https://${env:OTEL_GATEWAY_ENDPOINT}'
  );
  assert.deepEqual(vars, ['AR_IMMS_OTLP_CA_FILE', 'OTEL_GATEWAY_ENDPOINT']);

  const summary = formatComposerNodeSummaryLines({
    limit_mib: 512,
    spike_limit_mib: 128,
    check_interval: '5s',
  });
  assert.deepEqual(summary, ['limit_mib: 512 MiB', 'spike_limit_mib: 128 MiB']);

  const rawGraph = {
    schema_version: 'v1',
    extensions: [{ type: 'bearertokenauth', name: ' otlp ', id: 'stray', config: { filename: '${env:AR_IMMS_OTLP_TOKEN_FILE}' } }],
    receivers: [{ type: 'host_metrics', id: 'legacy-id', config: {} }],
    processors: [],
    exporters: [{ type: 'otlp_http', config: { endpoint: 'https://${env:OTEL_GATEWAY_ENDPOINT}' } }],
    pipelines: [
      { signal: 'metrics', receivers: ['host_metrics'], processors: [], exporters: ['otlp_http'] },
    ],
  };

  const sanitized = sanitizeComposerGraphForApi(rawGraph);
  assert.equal('id' in sanitized.extensions[0], false);
  assert.equal(sanitized.extensions[0].name, 'otlp');
  assert.equal('id' in sanitized.receivers[0], false);
  assert.equal('config' in sanitized.receivers[0], false);
  assert.equal('processors' in sanitized, false);
  assert.equal('processors' in sanitized.pipelines[0], false);

  const refs = extractComponentRefsFromGraph(sanitized);
  assert.equal(refs.length, 3);
});
