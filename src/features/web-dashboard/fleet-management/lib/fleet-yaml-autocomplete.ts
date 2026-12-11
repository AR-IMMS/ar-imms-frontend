import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import type {
  FleetCatalogComponent,
  FleetComponentKind,
  FleetJsonSchema,
} from '@/types/fleet-config';
import { FLEET_ENV_REFERENCE_PREFIX } from './fleet-composer-constants';

export type FleetYamlSuggestionKind =
  'section' | 'component' | 'property' | 'pipeline-ref' | 'env';

export interface FleetYamlSuggestion {
  id: string;
  label: string;
  detail: string;
  insertText: string;
  kind: FleetYamlSuggestionKind;
}

export interface FleetYamlContextHint {
  title: string;
  badge?: string;
  description?: string;
  meta?: string;
}

export interface FleetYamlAssistResult {
  suggestions: FleetYamlSuggestion[];
  contextHint: FleetYamlContextHint | null;
  replaceRange: [number, number];
}

const ROOT_SECTIONS: ReadonlyArray<{ key: string; detail: string }> = [
  { key: 'receivers', detail: 'Telemetry ingestion endpoints & scrapers' },
  {
    key: 'processors',
    detail: 'Batching, memory limits & attribute transforms',
  },
  { key: 'exporters', detail: 'OTLP & debug telemetry destinations' },
  { key: 'extensions', detail: 'Auth, health_check & Supervisor capabilities' },
  { key: 'connectors', detail: 'Signal-bridging pipelines (Raw YAML)' },
  { key: 'service', detail: 'Enabled extensions, pipelines & telemetry' },
];

const SECTION_KIND_MAP: Record<string, FleetComponentKind> = {
  receivers: 'receiver',
  processors: 'processor',
  exporters: 'exporter',
  extensions: 'extension',
  connectors: 'connector',
};

const SENSITIVE_KEY_HINT =
  /(password|passwd|token|secret|api_?key|authorization|private_?key|client_?secret|access_?key)/i;

function getAncestorPath(lines: string[], targetIdx: number): string[] {
  const stack: Array<{ indent: number; key: string }> = [];
  for (let i = 0; i <= targetIdx; i += 1) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('-')) {
      continue;
    }
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) {
      continue;
    }
    const indent = line.length - line.trimStart().length;
    const key = trimmed.slice(0, colonIdx).trim();
    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }
    if (i < targetIdx) {
      stack.push({ indent, key });
    }
  }
  return stack.map((item) => item.key);
}

function buildSnippetYaml(
  key: string,
  config: Record<string, unknown> | undefined,
  indent: number
): string {
  const pad = ' '.repeat(indent);
  if (!config || Object.keys(config).length === 0) {
    return `${key}: {}`;
  }
  const body = stringifyYaml(config, { indent: 2 }).trimEnd();
  const indentedBody = body
    .split('\n')
    .map((line) => `${pad}  ${line}`)
    .join('\n');
  return `${key}:\n${indentedBody}`;
}

function findSchemaProperty(
  schema: FleetJsonSchema | undefined,
  keyPath: string[]
): FleetJsonSchema | null {
  let current = schema;
  for (const segment of keyPath) {
    if (!current?.properties?.[segment]) {
      return null;
    }
    current = current.properties[segment];
  }
  return current ?? null;
}

function extractDeclaredKeys(
  yamlText: string,
  sectionName: 'receivers' | 'processors' | 'exporters'
): string[] {
  try {
    const parsed = parseYaml(yamlText) as Record<string, unknown> | null;
    const section = parsed?.[sectionName];
    if (section && typeof section === 'object' && !Array.isArray(section)) {
      return Object.keys(section);
    }
  } catch {
    return [];
  }
  return [];
}

function buildContextHint(
  matched: FleetCatalogComponent | undefined,
  topSection: string | undefined,
  ancestors: string[],
  colonPos: number,
  trimmedLeft: string,
  prefix: string
): FleetYamlContextHint | null {
  if (matched) {
    const subSchema =
      ancestors.length > 2
        ? findSchemaProperty(matched.json_schema, ancestors.slice(2))
        : matched.json_schema;
    const propName =
      colonPos > 0
        ? trimmedLeft.slice(0, colonPos).trim()
        : prefix || undefined;
    const propSchema =
      propName && subSchema?.properties?.[propName]
        ? subSchema.properties[propName]
        : null;
    const meta = propSchema
      ? `Field "${propName}": ${propSchema.type ?? 'value'}${propSchema.enum ? ` (${propSchema.enum.join(' | ')})` : ''}`
      : matched.supervisor_managed
        ? 'Supervisor-managed component'
        : matched.supported_signals?.length
          ? `Signals: ${matched.supported_signals.join(', ')}`
          : undefined;
    return {
      title: matched.display_name ?? matched.type,
      badge: `${matched.kind}/${matched.type}`,
      description: matched.description,
      meta,
    };
  }
  if (topSection && topSection in SECTION_KIND_MAP) {
    const info = ROOT_SECTIONS.find((s) => s.key === topSection);
    return {
      title: topSection,
      badge: 'OTel section',
      description: info?.detail,
    };
  }
  return null;
}

/** Computes schema-driven YAML autocomplete suggestions and active cursor context hints. */
export function computeYamlAssist(
  yamlText: string,
  cursorOffset: number,
  catalog: readonly FleetCatalogComponent[]
): FleetYamlAssistResult {
  const normalized = yamlText.replace(/\r\n/g, '\n');
  const clamped = Math.max(0, Math.min(cursorOffset, normalized.length));
  const beforeCursor = normalized.slice(0, clamped);
  const lineText = beforeCursor.slice(beforeCursor.lastIndexOf('\n') + 1);
  const allLines = normalized.split('\n');
  const currentLineIdx = beforeCursor.split('\n').length - 1;

  const indent = lineText.length - lineText.trimStart().length;
  const trimmedLeft = lineText.trimStart();
  const ancestors = getAncestorPath(allLines, currentLineIdx);
  const prefix = /([a-zA-Z0-9_/${}:-]*)$/.exec(trimmedLeft)?.[1] ?? '';
  const replaceRange: [number, number] = [clamped - prefix.length, clamped];
  const colonPos = trimmedLeft.indexOf(':');

  if (colonPos > 0) {
    const keyName = trimmedLeft.slice(0, colonPos).trim();
    if (SENSITIVE_KEY_HINT.test(keyName)) {
      const envName =
        [...ancestors, keyName]
          .filter((s) => !(s in SECTION_KIND_MAP))
          .join('_')
          .replace(/[^a-zA-Z0-9]+/g, '_')
          .toUpperCase() || 'SECRET_VAR';
      return {
        suggestions: [
          {
            id: `env-${envName}`,
            label: `${FLEET_ENV_REFERENCE_PREFIX}${envName}}`,
            detail: 'SecretGuard env reference',
            insertText: `'${FLEET_ENV_REFERENCE_PREFIX}${envName}}'`,
            kind: 'env',
          },
        ],
        contextHint: {
          title: keyName,
          badge: 'SecretGuard',
          description:
            'Literal secrets are rejected by BE SecretGuard. Reference an environment variable.',
        },
        replaceRange,
      };
    }
  }

  const topSection = ancestors[0];
  const compType = ancestors[1]?.split('/')[0];
  const kind = topSection ? SECTION_KIND_MAP[topSection] : undefined;
  const matched =
    kind && compType
      ? catalog.find((item) => item.kind === kind && item.type === compType)
      : undefined;
  const contextHint = buildContextHint(
    matched,
    topSection,
    ancestors,
    colonPos,
    trimmedLeft,
    prefix
  );

  const prefixLower = prefix.toLowerCase();
  const suggestions: FleetYamlSuggestion[] = [];

  if (indent === 0 && colonPos === -1) {
    for (const sec of ROOT_SECTIONS) {
      if (!prefixLower || sec.key.startsWith(prefixLower)) {
        suggestions.push({
          id: `sec-${sec.key}`,
          label: sec.key,
          detail: sec.detail,
          insertText: `${sec.key}:\n  `,
          kind: 'section',
        });
      }
    }
  } else if (kind && ancestors.length === 1 && colonPos === -1) {
    for (const c of catalog) {
      if (
        c.kind === kind &&
        (!prefixLower ||
          c.type.toLowerCase().includes(prefixLower) ||
          (c.display_name ?? '').toLowerCase().includes(prefixLower))
      ) {
        suggestions.push({
          id: `comp-${c.kind}-${c.type}`,
          label: c.type,
          detail: c.display_name ?? `${c.kind} component`,
          insertText: buildSnippetYaml(c.type, c.default_config, indent),
          kind: 'component',
        });
      }
    }
  } else if (matched && colonPos === -1) {
    const subSchema = findSchemaProperty(
      matched.json_schema,
      ancestors.slice(2)
    );
    for (const [k, prop] of Object.entries(subSchema?.properties ?? {})) {
      if (!prefixLower || k.toLowerCase().includes(prefixLower)) {
        const insertText =
          prop.type === 'object'
            ? `${k}:\n${' '.repeat(indent + 2)}`
            : prop.type === 'array'
              ? `${k}: []`
              : `${k}: `;
        suggestions.push({
          id: `prop-${k}`,
          label: k,
          detail: prop.type ?? 'property',
          insertText,
          kind: 'property',
        });
      }
    }
  } else if (
    topSection === 'service' &&
    ancestors[1] === 'pipelines' &&
    (ancestors[3] === 'receivers' ||
      ancestors[3] === 'processors' ||
      ancestors[3] === 'exporters')
  ) {
    for (const key of extractDeclaredKeys(normalized, ancestors[3])) {
      if (!prefixLower || key.toLowerCase().includes(prefixLower)) {
        suggestions.push({
          id: `ref-${key}`,
          label: key,
          detail: `Declared in ${ancestors[3]}`,
          insertText: key,
          kind: 'pipeline-ref',
        });
      }
    }
  }

  return { suggestions: suggestions.slice(0, 8), contextHint, replaceRange };
}
