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
  getPipelineId,
  getPipelineKeys,
  isGraphDeployable,
  moveProcessorInPipeline,
  toggleNodeInPipeline,
} = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-composer-graph.ts'
);
const {
  ensureManagedEgressInGraph,
  isManagedEgressNode,
  isVisualExporterAllowed,
} = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-composer-egress.ts'
);
const {
  hasPreservedRawBlocks,
  parseYamlForComposerSync,
  serializeComposerToYaml,
} = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-composer-yaml-sync.ts'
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

test('parseYamlForComposerSync and serializeComposerToYaml round-trip extensions and named pipelines', () => {
  const yaml = `
extensions:
  bearertokenauth/otlp:
    filename: \${env:AR_IMMS_OTLP_TOKEN_FILE}
  file_storage/checkpoints:
    directory: /var/lib/otel/checkpoints
receivers:
  host_metrics:
    collection_interval: 30s
  docker_stats:
    endpoint: unix:///var/run/docker.sock
processors:
  memory_limiter:
    limit_mib: 256
  batch:
    timeout: 5s
exporters:
  otlp_http:
    endpoint: https://\${env:OTEL_GATEWAY_ENDPOINT}
    auth:
      authenticator: bearertokenauth/otlp
  debug:
    verbosity: basic
service:
  extensions:
    - bearertokenauth/otlp
    - file_storage/checkpoints
  pipelines:
    metrics/host-metrics-otlp:
      receivers: [host_metrics]
      processors: [memory_limiter, batch]
      exporters: [otlp_http]
    metrics/docker-stats-otlp:
      receivers: [docker_stats]
      processors: [batch]
      exporters: [otlp_http]
`;

  const parsed = parseYamlForComposerSync(yaml);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.equal(hasPreservedRawBlocks(parsed.data.preservedRawBlocks), false);
  assert.equal(parsed.data.graph.extensions?.length, 2);
  assert.equal(parsed.data.graph.pipelines.length, 2);
  assert.equal(
    getPipelineId(parsed.data.graph.pipelines[0]),
    'metrics/host-metrics-otlp'
  );
  assert.equal(
    getPipelineId(parsed.data.graph.pipelines[1]),
    'metrics/docker-stats-otlp'
  );

  const reserialized = serializeComposerToYaml(
    parsed.data.graph,
    parsed.data.preservedRawBlocks
  );
  assert.match(reserialized, /metrics\/host-metrics-otlp:/);
  assert.match(reserialized, /metrics\/docker-stats-otlp:/);
  assert.match(reserialized, /bearertokenauth\/otlp:/);
  assert.match(reserialized, /file_storage\/checkpoints:/);

  // Scoped mutation only touches the targeted named pipeline
  const toggled = toggleNodeInPipeline(
    parsed.data.graph,
    'metrics',
    { kind: 'exporter', key: 'debug' },
    'metrics/docker-stats-otlp'
  );
  assert.deepEqual(
    getPipelineKeys(toggled, 'metrics', 'exporter', 'metrics/host-metrics-otlp'),
    ['otlp_http']
  );
  assert.deepEqual(
    getPipelineKeys(toggled, 'metrics', 'exporter', 'metrics/docker-stats-otlp'),
    ['otlp_http', 'debug']
  );
});

test('isGraphDeployable matches compiler.go and managed egress lock ignores debug/named exporters', () => {
  const incomplete = {
    ...createEmptyComposerGraph(),
    receivers: [{ type: 'host_metrics' }],
    exporters: [{ type: 'otlp_http' }],
    pipelines: [
      { signal: 'metrics', receivers: ['host_metrics'], exporters: ['otlp_http'] },
      { signal: 'logs', receivers: [], exporters: ['otlp_http'] },
    ],
  };
  assert.equal(isGraphDeployable(incomplete), false);

  const complete = {
    ...incomplete,
    pipelines: [incomplete.pipelines[0]],
  };
  assert.equal(isGraphDeployable(complete), true);

  assert.equal(
    isManagedEgressNode('exporter', {
      type: 'otlp_http',
      config: { auth: { authenticator: 'bearertokenauth/otlp' } },
    }),
    true
  );
  assert.equal(
    isManagedEgressNode('exporter', {
      type: 'otlp_http',
      name: 'secondary',
      config: { endpoint: 'https://other.example.com' },
    }),
    false
  );
  assert.equal(isManagedEgressNode('exporter', { type: 'debug' }), false);
  assert.equal(
    isVisualExporterAllowed({ kind: 'exporter', type: 'debug' }),
    true
  );
  assert.equal(
    isVisualExporterAllowed({ kind: 'exporter', type: 'otlp_grpc' }),
    false
  );
});
