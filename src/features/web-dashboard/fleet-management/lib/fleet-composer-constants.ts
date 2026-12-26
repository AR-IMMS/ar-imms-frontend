import type {
  FleetComponentKind,
  FleetComposerNodeKind,
  FleetComposerSignal,
  FleetRevisionSource,
} from '@/types/fleet-config';

export const FLEET_REVISION_SOURCE_LABEL: Record<FleetRevisionSource, string> =
  {
    COMPOSER: 'Composer',
    RAW_YAML: 'Raw YAML',
  };

export const FLEET_REVISION_SOURCE_STYLES: Record<FleetRevisionSource, string> =
  {
    COMPOSER:
      'border-indigo-400/35 bg-indigo-500/15 text-indigo-300 light:border-indigo-600/30 light:bg-indigo-500/10 light:text-indigo-700',
    RAW_YAML:
      'border-sky-500/30 bg-sky-500/12 text-sky-300 light:border-sky-600/30 light:bg-sky-500/10 light:text-sky-700',
  };

export const FLEET_REVISION_SOURCE_OPTIONS: ReadonlyArray<{
  value: FleetRevisionSource;
  label: string;
}> = (['COMPOSER', 'RAW_YAML'] as const).map((value) => ({
  value,
  label: FLEET_REVISION_SOURCE_LABEL[value],
}));

export const FLEET_COMPONENT_KIND_STYLES: Record<FleetComponentKind, string> = {
  receiver: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  processor: 'border-amber/35 bg-amber/10 text-amber',
  exporter: 'border-primary/35 bg-primary/10 text-primary',
  connector: 'border-entity-node/35 bg-entity-node/10 text-entity-node',
  extension: 'border-border bg-surface-2 text-muted-foreground',
};

export const FLEET_COMPOSER_SIGNALS: readonly FleetComposerSignal[] = [
  'metrics',
  'logs',
  'traces',
];

export const FLEET_SIGNAL_LABEL: Record<FleetComposerSignal, string> = {
  metrics: 'Metrics',
  logs: 'Logs',
  traces: 'Traces',
};

export const FLEET_COMPOSER_KINDS: readonly FleetComposerNodeKind[] = [
  'receiver',
  'processor',
  'exporter',
];

export const FLEET_COMPOSER_GROUP_KEY = {
  receiver: 'receivers',
  processor: 'processors',
  exporter: 'exporters',
} as const;

export const FLEET_CATALOG_KIND_TABS: ReadonlyArray<{
  value: FleetComponentKind | 'all';
  label: string;
}> = [
  { value: 'all', label: 'All' },
  { value: 'receiver', label: 'Receivers' },
  { value: 'processor', label: 'Processors' },
  { value: 'exporter', label: 'Exporters' },
  { value: 'connector', label: 'Connectors' },
  { value: 'extension', label: 'Extensions' },
];

/** Keys whose literal values must use `${env:VAR_NAME}` per BE SecretGuard. */
export const FLEET_SENSITIVE_KEY_PATTERN =
  /(token|password|secret|api_?key|authorization)/i;
export const FLEET_ENV_REFERENCE_PREFIX = '${env:';
export const FLEET_SECRET_ENV_HINT = '${env:VAR_NAME}';
export const FLEET_DIAGNOSTIC_LINE_PATTERNS: readonly RegExp[] = [
  /\bline\s+(\d+)/i,
  /\bat\s+(\d+):\d+/i,
  /:(\d+):\d+/,
];

export const FLEET_YAML_LINE_HEIGHT_PX = 20;
export const FLEET_YAML_EDITOR_PLACEHOLDER =
  'receivers:\n  otlp:\n    protocols:\n      grpc: {}\nexporters:\n  debug: {}\nservice:\n  pipelines:\n    metrics:\n      receivers: [otlp]\n      exporters: [debug]';

export const FLEET_COMPOSER_INPUT_CLASS =
  'h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';

export const FLEET_GRAPH_LAYOUT = {
  nodeWidth: 176,
  nodeHeight: 44,
  rowGap: 16,
  columnGap: 72,
  paddingX: 16,
  headerHeight: 28,
  paddingBottom: 16,
} as const;
