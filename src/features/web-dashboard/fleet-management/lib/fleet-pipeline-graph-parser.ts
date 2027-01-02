import { LineCounter, parseDocument, stringify as stringifyYaml } from 'yaml';
import type {
  FleetComponentKind,
  FleetComposerSignal,
} from '@/types/fleet-config';

export interface ParsedPipelineNode {
  key: string;
  kind: FleetComponentKind;
  type: string;
  id?: string;
  config: Record<string, unknown>;
  configYaml: string;
  summaryLines: string[];
}

export interface ParsedPipeline {
  name: string;
  signal: FleetComposerSignal;
  receivers: string[];
  processors: string[];
  exporters: string[];
}

export interface ParsedConfigPipelineGraph {
  nodes: Record<FleetComponentKind, Record<string, ParsedPipelineNode>>;
  pipelinesBySignal: Record<FleetComposerSignal, ParsedPipeline[]>;
  allPipelines: ParsedPipeline[];
  serviceExtensions: string[];
  declaredExtensions: string[];
  declaredConnectors: string[];
}

export type ParseConfigPipelineGraphOutcome =
  { ok: true; data: ParsedConfigPipelineGraph } | { ok: false; error: string };

const SIGNALS: readonly FleetComposerSignal[] = ['metrics', 'logs', 'traces'];
const ENV_REF_REGEX = /\$\{(?:env:)?([A-Z][A-Z0-9_]*)\}/g;
const MAX_SUMMARY_LINES = 2;
const MAX_SUMMARY_VALUE_CHARS = 34;
const MAX_ENV_PATHS_PER_VAR = 3;

const PREFERRED_SUMMARY_KEYS: readonly string[] = [
  'collection_interval',
  'scrape_interval',
  'interval',
  'limit_mib',
  'spike_limit_mib',
  'timeout',
  'send_batch_size',
  'endpoint',
  'channel',
  'detectors',
  'units',
  'include',
  'protocols',
];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function splitComponentKey(key: string): { type: string; id?: string } {
  const slashIndex = key.indexOf('/');
  if (slashIndex <= 0) {
    return { type: key.trim() };
  }
  const type = key.slice(0, slashIndex).trim();
  const id = key.slice(slashIndex + 1).trim();
  return id ? { type, id } : { type };
}

function readStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function truncateValue(raw: string): string {
  if (raw.length <= MAX_SUMMARY_VALUE_CHARS) {
    return raw;
  }
  return `${raw.slice(0, MAX_SUMMARY_VALUE_CHARS - 1)}…`;
}

function formatSummaryValue(key: string, value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    return truncateValue(trimmed);
  }
  if (typeof value === 'number') {
    if (key === 'limit_mib' || key === 'spike_limit_mib') {
      return `${value} MiB`;
    }
    return String(value);
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  if (Array.isArray(value)) {
    const scalars = value
      .filter(
        (item) =>
          typeof item === 'string' ||
          typeof item === 'number' ||
          typeof item === 'boolean'
      )
      .map((item) => String(item).trim())
      .filter(Boolean);
    if (scalars.length === 0) return null;
    return truncateValue(scalars.join(', '));
  }
  if (isPlainRecord(value)) {
    const keys = Object.keys(value);
    if (keys.length === 0) return null;
    if (key === 'protocols') {
      return truncateValue(keys.join(', '));
    }
  }
  return null;
}

function extractNodeSummaryLines(config: Record<string, unknown>): string[] {
  const lines: string[] = [];
  const usedKeys = new Set<string>();

  for (const preferred of PREFERRED_SUMMARY_KEYS) {
    if (lines.length >= MAX_SUMMARY_LINES) break;
    if (!(preferred in config)) continue;
    const formatted = formatSummaryValue(preferred, config[preferred]);
    if (formatted) {
      lines.push(`${preferred}: ${formatted}`);
      usedKeys.add(preferred);
    }
  }

  if (lines.length < MAX_SUMMARY_LINES) {
    for (const [key, value] of Object.entries(config)) {
      if (lines.length >= MAX_SUMMARY_LINES) break;
      if (usedKeys.has(key)) continue;
      const formatted = formatSummaryValue(key, value);
      if (formatted) {
        lines.push(`${key}: ${formatted}`);
      }
    }
  }

  return lines;
}

function parseKindSection(
  kind: FleetComponentKind,
  section: unknown
): Record<string, ParsedPipelineNode> {
  const result: Record<string, ParsedPipelineNode> = {};
  if (!isPlainRecord(section)) {
    return result;
  }

  for (const [key, rawValue] of Object.entries(section)) {
    const config = isPlainRecord(rawValue) ? rawValue : {};
    const { type, id } = splitComponentKey(key);
    const configYaml =
      Object.keys(config).length > 0
        ? stringifyYaml({ [key]: config }, { indent: 2 }).trimEnd()
        : `${key}: {}`;

    result[key] = {
      key,
      kind,
      type,
      ...(id ? { id } : {}),
      config,
      configYaml,
      summaryLines: extractNodeSummaryLines(config),
    };
  }

  return result;
}

function matchSignalPrefix(pipelineName: string): FleetComposerSignal | null {
  const prefix = pipelineName.trim().toLowerCase().split('/')[0];
  return SIGNALS.includes(prefix as FleetComposerSignal)
    ? (prefix as FleetComposerSignal)
    : null;
}

/**
 * Parses an OTel Collector YAML document into a read-only pipeline graph structure,
 * supporting both canonical (`metrics`, `logs`, `traces`) and named pipelines
 * (`metrics/host`, `logs/app`, etc.). Never throws on malformed input.
 */
export function parseConfigPipelineGraph(
  rawYaml: string
): ParseConfigPipelineGraphOutcome {
  const trimmed = rawYaml.trim();
  if (!trimmed) {
    return { ok: false, error: 'Configuration YAML is empty.' };
  }

  const normalized = rawYaml.replace(/\r\n/g, '\n');
  const lineCounter = new LineCounter();
  const doc = parseDocument(normalized, { lineCounter });

  if (doc.errors.length > 0) {
    const firstErr = doc.errors[0];
    return {
      ok: false,
      error: firstErr?.message.split('\n')[0]?.trim() || 'YAML syntax error.',
    };
  }

  let parsed: unknown;
  try {
    parsed = doc.toJS();
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : 'Unable to parse YAML value.',
    };
  }

  if (!isPlainRecord(parsed)) {
    return { ok: false, error: 'YAML root must be a key-value mapping.' };
  }

  const nodes: Record<
    FleetComponentKind,
    Record<string, ParsedPipelineNode>
  > = {
    receiver: parseKindSection('receiver', parsed.receivers),
    processor: parseKindSection('processor', parsed.processors),
    exporter: parseKindSection('exporter', parsed.exporters),
    extension: parseKindSection('extension', parsed.extensions),
    connector: parseKindSection('connector', parsed.connectors),
  };

  const pipelinesBySignal: Record<FleetComposerSignal, ParsedPipeline[]> = {
    metrics: [],
    logs: [],
    traces: [],
  };
  const allPipelines: ParsedPipeline[] = [];
  let serviceExtensions: string[] = [];

  if (isPlainRecord(parsed.service)) {
    serviceExtensions = readStringArray(parsed.service.extensions);
    if (isPlainRecord(parsed.service.pipelines)) {
      for (const [pipelineName, pipelineDef] of Object.entries(
        parsed.service.pipelines
      )) {
        const signal = matchSignalPrefix(pipelineName);
        if (!signal || !isPlainRecord(pipelineDef)) {
          continue;
        }
        const pipeline: ParsedPipeline = {
          name: pipelineName,
          signal,
          receivers: readStringArray(pipelineDef.receivers),
          processors: readStringArray(pipelineDef.processors),
          exporters: readStringArray(pipelineDef.exporters),
        };
        pipelinesBySignal[signal].push(pipeline);
        allPipelines.push(pipeline);
      }
    }
  }

  return {
    ok: true,
    data: {
      nodes,
      pipelinesBySignal,
      allPipelines,
      serviceExtensions,
      declaredExtensions: Object.keys(nodes.extension),
      declaredConnectors: Object.keys(nodes.connector),
    },
  };
}

/**
 * Traverses an OTel YAML document to map each referenced environment variable name
 * (`${env:VAR}` or `${VAR}`) to up to 3 dotted YAML paths where it appears.
 */
export function extractEnvVarReferences(
  rawYaml: string
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  if (!rawYaml.trim()) {
    return result;
  }

  const doc = parseDocument(rawYaml.replace(/\r\n/g, '\n'));
  if (doc.errors.length > 0) {
    return result;
  }

  let parsed: unknown;
  try {
    parsed = doc.toJS();
  } catch {
    return result;
  }

  const recordPath = (varName: string, path: string) => {
    const existing = result[varName] ?? [];
    if (!existing.includes(path) && existing.length < MAX_ENV_PATHS_PER_VAR) {
      existing.push(path);
      result[varName] = existing;
    }
  };

  const walk = (value: unknown, path: string) => {
    if (typeof value === 'string') {
      ENV_REF_REGEX.lastIndex = 0;
      let match: RegExpExecArray | null = ENV_REF_REGEX.exec(value);
      while (match !== null) {
        const varName = match[1];
        if (varName) {
          recordPath(varName, path || 'root');
        }
        match = ENV_REF_REGEX.exec(value);
      }
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        walk(item, `${path}[${index}]`);
      });
      return;
    }
    if (isPlainRecord(value)) {
      for (const [key, nested] of Object.entries(value)) {
        const nextPath = path ? `${path}.${key}` : key;
        walk(nested, nextPath);
      }
    }
  };

  walk(parsed, '');
  return result;
}
