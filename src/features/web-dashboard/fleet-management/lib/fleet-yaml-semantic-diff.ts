import { parse as parseYaml } from 'yaml';

export type FleetSemanticChangeType = 'added' | 'removed' | 'modified';

export interface FleetSemanticDiffEntry {
  section: string;
  path: string;
  changeType: FleetSemanticChangeType;
  before?: string;
  after?: string;
}

export interface FleetSemanticDiffResult {
  parseError: boolean;
  entries: FleetSemanticDiffEntry[];
  addedCount: number;
  removedCount: number;
  modifiedCount: number;
}

const SECTION_ORDER: readonly string[] = [
  'receivers',
  'processors',
  'exporters',
  'extensions',
  'connectors',
  'service',
];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeValue);
  }
  if (isPlainRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      out[key] = normalizeValue(value[key]);
    }
    return out;
  }
  return value;
}

function formatSemanticValue(value: unknown): string {
  if (value === undefined) {
    return '—';
  }
  if (typeof value === 'string') {
    return value.length > 80 ? `${value.slice(0, 77)}…` : value;
  }
  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    value === null
  ) {
    return String(value);
  }
  const serialized = JSON.stringify(normalizeValue(value));
  return serialized.length > 100 ? `${serialized.slice(0, 97)}…` : serialized;
}

function getOrderedKeys(
  prevObj: Record<string, unknown>,
  currObj: Record<string, unknown>,
  isRoot: boolean
): string[] {
  const keySet = new Set([...Object.keys(prevObj), ...Object.keys(currObj)]);
  const keys = Array.from(keySet);
  if (!isRoot) {
    return keys.sort();
  }
  return keys.sort((a, b) => {
    const ia = SECTION_ORDER.indexOf(a);
    const ib = SECTION_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) {
      return ia - ib;
    }
    if (ia !== -1) {
      return -1;
    }
    if (ib !== -1) {
      return 1;
    }
    return a.localeCompare(b);
  });
}

function collectDiffEntries(
  prevVal: unknown,
  currVal: unknown,
  section: string,
  path: string,
  entries: FleetSemanticDiffEntry[]
) {
  if (prevVal === undefined && currVal === undefined) {
    return;
  }

  if (prevVal === undefined) {
    entries.push({
      section,
      path,
      changeType: 'added',
      after: formatSemanticValue(currVal),
    });
    return;
  }

  if (currVal === undefined) {
    entries.push({
      section,
      path,
      changeType: 'removed',
      before: formatSemanticValue(prevVal),
    });
    return;
  }

  if (isPlainRecord(prevVal) && isPlainRecord(currVal)) {
    const keys = getOrderedKeys(prevVal, currVal, path === '');
    if (keys.length === 0) {
      return;
    }
    for (const key of keys) {
      const nextSection = path === '' ? key : section;
      const nextPath = path ? `${path}.${key}` : key;
      collectDiffEntries(
        prevVal[key],
        currVal[key],
        nextSection,
        nextPath,
        entries
      );
    }
    return;
  }

  const prevNorm = JSON.stringify(normalizeValue(prevVal));
  const currNorm = JSON.stringify(normalizeValue(currVal));
  if (prevNorm !== currNorm) {
    entries.push({
      section,
      path,
      changeType: 'modified',
      before: formatSemanticValue(prevVal),
      after: formatSemanticValue(currVal),
    });
  }
}

/**
 * Computes a structural, formatting-independent YAML semantic diff grouped by top-level OTel sections.
 */
export function computeYamlSemanticDiff(
  previousYaml: string,
  currentYaml: string
): FleetSemanticDiffResult {
  let prevDoc: unknown = {};
  let currDoc: unknown = {};

  try {
    prevDoc = previousYaml.trim() ? (parseYaml(previousYaml) ?? {}) : {};
    currDoc = currentYaml.trim() ? (parseYaml(currentYaml) ?? {}) : {};
  } catch {
    return {
      parseError: true,
      entries: [],
      addedCount: 0,
      removedCount: 0,
      modifiedCount: 0,
    };
  }

  const prevRoot = isPlainRecord(prevDoc) ? prevDoc : {};
  const currRoot = isPlainRecord(currDoc) ? currDoc : {};
  const entries: FleetSemanticDiffEntry[] = [];

  collectDiffEntries(prevRoot, currRoot, 'config', '', entries);

  let addedCount = 0;
  let removedCount = 0;
  let modifiedCount = 0;
  for (const entry of entries) {
    if (entry.changeType === 'added') {
      addedCount += 1;
    } else if (entry.changeType === 'removed') {
      removedCount += 1;
    } else {
      modifiedCount += 1;
    }
  }

  return {
    parseError: false,
    entries,
    addedCount,
    removedCount,
    modifiedCount,
  };
}
