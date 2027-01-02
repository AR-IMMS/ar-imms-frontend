import {
  FLEET_DIAGNOSTIC_LINE_PATTERNS,
  FLEET_ENV_REFERENCE_PREFIX,
  FLEET_SENSITIVE_KEY_PATTERN,
} from './fleet-composer-constants';

export function isSensitiveFieldKey(key: string): boolean {
  return FLEET_SENSITIVE_KEY_PATTERN.test(key);
}

const ENV_FALLBACK_PATTERN = /\$\{env:([A-Za-z_][A-Za-z0-9_]*):-([^}]+)\}/;

export function extractEnvFallbackDefault(value: string): {
  varName: string;
  defaultLiteral: string;
} | null {
  const match = ENV_FALLBACK_PATTERN.exec(value);
  if (!match?.[1]) {
    return null;
  }
  return {
    varName: match[1],
    defaultLiteral: match[2] ?? '',
  };
}

export function isEnvReference(value: string): boolean {
  if (ENV_FALLBACK_PATTERN.test(value)) {
    return false;
  }
  return value.includes(FLEET_ENV_REFERENCE_PREFIX);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Collects dotted paths of sensitive string fields that hold a literal value. */
export function findLiteralSecretPaths(
  value: unknown,
  parentPath = ''
): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      findLiteralSecretPaths(item, `${parentPath}[${index}]`)
    );
  }
  if (!isPlainRecord(value)) {
    return [];
  }
  return Object.entries(value).flatMap(([key, child]) => {
    const path = parentPath ? `${parentPath}.${key}` : key;
    if (
      typeof child === 'string' &&
      child.trim().length > 0 &&
      (extractEnvFallbackDefault(child) !== null ||
        (isSensitiveFieldKey(key) && !isEnvReference(child)))
    ) {
      return [path];
    }
    return findLiteralSecretPaths(child, path);
  });
}

export function parseDiagnosticLine(diagnostic: string): number | null {
  for (const pattern of FLEET_DIAGNOSTIC_LINE_PATTERNS) {
    const matched = pattern.exec(diagnostic);
    if (matched?.[1]) {
      const line = Number(matched[1]);
      if (Number.isFinite(line) && line > 0) {
        return line;
      }
    }
  }
  return null;
}
