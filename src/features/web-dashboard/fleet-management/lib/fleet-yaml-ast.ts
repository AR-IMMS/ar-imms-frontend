import {
  LineCounter,
  isMap,
  isNode,
  isScalar,
  isSeq,
  parseDocument,
} from 'yaml';
import { FLEET_ENV_REFERENCE_PREFIX } from './fleet-composer-constants';
import {
  extractEnvFallbackDefault,
  parseDiagnosticLine,
} from './fleet-composer-secrets';

export interface FleetYamlSyntaxError {
  line: number;
  col: number;
  message: string;
}

export interface FleetSecretFinding {
  line: number;
  col: number;
  path: string;
  key: string;
  reason: string;
  suggestedEnvVar: string;
  range?: [number, number];
}

const AST_SENSITIVE_KEY_PATTERN =
  /(password|passwd|token|secret|api_?key|authorization|private_?key|client_?secret|access_?key|credential|bearer)/i;
const URI_CREDENTIALS_PATTERN = /^[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:[^/\s@]+@/i;
const AUTH_SCHEME_VALUE_PATTERN = /^(Bearer|Basic)\s+[A-Za-z0-9._~+/-]{8,}=*$/i;
const PEM_KEY_PATTERN = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;

function normalizeNewlines(yamlText: string): string {
  return yamlText.replace(/\r\n/g, '\n');
}

function toLineCol(
  lineCounter: LineCounter,
  offset: number
): { line: number; col: number } {
  const pos = lineCounter.linePos(Math.max(0, offset));
  return { line: pos.line || 1, col: pos.col || 1 };
}

function sanitizeEnvVar(path: string, key: string): string {
  const segments = path
    .split('.')
    .filter(
      (part) =>
        part.length > 0 &&
        part !== 'receivers' &&
        part !== 'processors' &&
        part !== 'exporters' &&
        part !== 'extensions' &&
        part !== 'connectors'
    );
  const base = (segments.length > 0 ? segments : [key])
    .join('_')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
  return base || 'SECRET_VALUE';
}

function classifySecretReason(key: string, value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const fallback = extractEnvFallbackDefault(trimmed);
  if (fallback) {
    return `Env fallback literal "\${env:${fallback.varName}:-...}" rejected — use "\${env:${fallback.varName}}"`;
  }
  if (trimmed.includes(FLEET_ENV_REFERENCE_PREFIX)) {
    return null;
  }
  if (PEM_KEY_PATTERN.test(trimmed)) {
    return 'Embedded private key material';
  }
  if (URI_CREDENTIALS_PATTERN.test(trimmed)) {
    return 'URI contains embedded credentials';
  }
  if (AUTH_SCHEME_VALUE_PATTERN.test(trimmed)) {
    return 'Hardcoded authorization credential';
  }
  if (AST_SENSITIVE_KEY_PATTERN.test(key)) {
    return `Plaintext literal for sensitive key "${key}"`;
  }
  return null;
}

/**
 * Inspects YAML syntax using the `yaml` AST parser and returns 1-based line/col errors.
 */
export function inspectYamlSyntax(yamlText: string): FleetYamlSyntaxError[] {
  const normalized = normalizeNewlines(yamlText);
  if (!normalized.trim()) {
    return [];
  }
  const lineCounter = new LineCounter();
  const doc = parseDocument(normalized, { lineCounter });
  return doc.errors.map((err) => {
    const startOffset = Array.isArray(err.pos) ? err.pos[0] : 0;
    const { line, col } = toLineCol(lineCounter, startOffset);
    const firstLineMsg =
      err.message.split('\n')[0]?.trim() || 'YAML syntax error';
    return { line, col, message: firstLineMsg };
  });
}

/**
 * Walks parsed YAML AST nodes (ignoring comments) to locate literal secrets and credentials.
 */
export function findYamlSecretFindings(yamlText: string): FleetSecretFinding[] {
  const normalized = normalizeNewlines(yamlText);
  if (!normalized.trim()) {
    return [];
  }
  const lineCounter = new LineCounter();
  const doc = parseDocument(normalized, { lineCounter });
  const findings: FleetSecretFinding[] = [];

  function walk(node: unknown, path: string, lastKey: string) {
    if (!isNode(node)) {
      return;
    }
    if (isMap(node)) {
      for (const pair of node.items) {
        const keyText = isScalar(pair.key) ? String(pair.key.value ?? '') : '';
        const childPath =
          path && keyText ? `${path}.${keyText}` : keyText || path;
        walk(pair.value, childPath, keyText || lastKey);
      }
      return;
    }
    if (isSeq(node)) {
      node.items.forEach((item, index) => {
        walk(item, `${path}[${index}]`, lastKey);
      });
      return;
    }
    if (isScalar(node) && typeof node.value === 'string') {
      const reason = classifySecretReason(lastKey, node.value);
      if (!reason) {
        return;
      }
      const fallback = extractEnvFallbackDefault(node.value.trim());
      const startOffset = node.range?.[0] ?? 0;
      const valueEnd = node.range?.[1];
      const { line, col } = toLineCol(lineCounter, startOffset);
      findings.push({
        line,
        col,
        path: path || lastKey || 'value',
        key: lastKey || 'secret',
        reason,
        suggestedEnvVar: fallback?.varName || sanitizeEnvVar(path, lastKey),
        ...(typeof node.range?.[0] === 'number' && typeof valueEnd === 'number'
          ? { range: [node.range[0], valueEnd] as [number, number] }
          : {}),
      });
    }
  }

  walk(doc.contents, '', '');
  return findings;
}

/**
 * Replaces a detected plaintext secret finding with `'${env:VAR_NAME}'`.
 */
export function replaceSecretFindingWithEnv(
  yamlText: string,
  finding: FleetSecretFinding
): string {
  const normalized = normalizeNewlines(yamlText);
  const replacement = `'${FLEET_ENV_REFERENCE_PREFIX}${finding.suggestedEnvVar}}'`;
  if (
    finding.range &&
    finding.range[0] >= 0 &&
    finding.range[1] >= finding.range[0] &&
    finding.range[1] <= normalized.length
  ) {
    return (
      normalized.slice(0, finding.range[0]) +
      replacement +
      normalized.slice(finding.range[1])
    );
  }
  const lines = normalized.split('\n');
  const idx = finding.line - 1;
  if (idx >= 0 && idx < lines.length) {
    const colonIdx = lines[idx].indexOf(':');
    if (colonIdx !== -1) {
      lines[idx] = `${lines[idx].slice(0, colonIdx + 1)} ${replacement}`;
    }
  }
  return lines.join('\n');
}

/**
 * Resolves a backend validation diagnostic string to a 1-based line number using
 * regex patterns first, then AST key/path lookup when BE omits line numbers.
 */
export function resolveDiagnosticLine(
  yamlText: string,
  diagnostic: string
): number | null {
  const direct = parseDiagnosticLine(diagnostic);
  if (direct) {
    return direct;
  }
  const normalized = normalizeNewlines(yamlText);
  if (!normalized.trim() || !diagnostic.trim()) {
    return null;
  }

  const lineCounter = new LineCounter();
  const doc = parseDocument(normalized, { lineCounter });
  const keyLines = new Map<string, number>();

  function indexNode(node: unknown, path: string) {
    if (!isNode(node) || !isMap(node)) {
      return;
    }
    for (const pair of node.items) {
      if (!isScalar(pair.key)) {
        continue;
      }
      const keyText = String(pair.key.value ?? '').trim();
      if (!keyText) {
        continue;
      }
      const fullPath = path ? `${path}.${keyText}` : keyText;
      const offset = pair.key.range?.[0];
      if (typeof offset === 'number') {
        const { line } = toLineCol(lineCounter, offset);
        keyLines.set(fullPath.toLowerCase(), line);
        if (!keyLines.has(keyText.toLowerCase())) {
          keyLines.set(keyText.toLowerCase(), line);
        }
      }
      indexNode(pair.value, fullPath);
    }
  }

  indexNode(doc.contents, '');

  const pathCandidates =
    diagnostic.match(/[a-zA-Z0-9_-]+(?:(?:::|\.)[a-zA-Z0-9_/-]+)+/g) ?? [];
  for (const rawCandidate of pathCandidates) {
    const dotted = rawCandidate.replace(/::/g, '.').toLowerCase();
    const parts = dotted.split('.');
    for (let len = parts.length; len >= 1; len -= 1) {
      const subPath = parts.slice(0, len).join('.');
      const matchedLine = keyLines.get(subPath);
      if (matchedLine) {
        return matchedLine;
      }
    }
  }

  const quotedTokens = diagnostic.match(/["'`]([a-zA-Z0-9_/-]+)["'`]/g) ?? [];
  for (const quoted of quotedTokens) {
    const token = quoted.slice(1, -1).toLowerCase();
    const matchedLine = keyLines.get(token);
    if (matchedLine) {
      return matchedLine;
    }
  }

  return null;
}
