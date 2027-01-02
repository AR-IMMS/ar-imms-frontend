export interface AssetNameRecord {
  id: string;
  name: string;
  rackId?: string | null;
  hostname?: string | null;
}

export type AssetNameMap = Record<string, AssetNameRecord>;

export interface ResolvedAssetDisplay {
  label: string;
  rawRef: string | null;
  assetId: string | null;
  rackId: string | null;
  isResolved: boolean;
}

const UUID_PATTERN =
  '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const ASSET_PREFIX_UUID_RE = new RegExp(`\\basset:(${UUID_PATTERN})\\b`, 'g');
const EXACT_ASSET_UUID_RE = new RegExp(`^(?:asset:)?(${UUID_PATTERN})$`, 'i');
const TITLE_HOST_SUFFIX_RE = /\bon\s+([a-zA-Z0-9][a-zA-Z0-9._-]{1,120})\s*$/;
const PLACEHOLDER_HOSTS = new Set([
  'unresolved-target',
  'unknown',
  'unassigned',
  'none',
  'n/a',
]);

export function extractUnlinkedHostFromTitle(
  title: string | null | undefined
): string | null {
  if (!title) {
    return null;
  }
  const match = TITLE_HOST_SUFFIX_RE.exec(title.trim());
  const host = match?.[1]?.trim();
  if (!host || PLACEHOLDER_HOSTS.has(host.toLowerCase())) {
    return null;
  }
  return host;
}

export function extractAssetUuid(
  ref: string | null | undefined
): string | null {
  if (!ref) {
    return null;
  }
  const match = EXACT_ASSET_UUID_RE.exec(ref.trim());
  return match?.[1] ?? null;
}

function lookupRecord(
  ref: string,
  assetNameMap: AssetNameMap
): AssetNameRecord | undefined {
  const trimmed = ref.trim();
  if (!trimmed) {
    return undefined;
  }
  if (assetNameMap[trimmed]) {
    return assetNameMap[trimmed];
  }
  const lower = trimmed.toLowerCase();
  if (assetNameMap[lower]) {
    return assetNameMap[lower];
  }
  const uuid = extractAssetUuid(trimmed);
  if (uuid) {
    return (
      assetNameMap[uuid] ??
      assetNameMap[uuid.toLowerCase()] ??
      assetNameMap[`asset:${uuid}`] ??
      assetNameMap[`asset:${uuid.toLowerCase()}`]
    );
  }
  return undefined;
}

export function resolveAssetDisplayName(
  ref: string | null | undefined,
  assetNameMap: AssetNameMap = {}
): ResolvedAssetDisplay {
  if (!ref || !ref.trim()) {
    return {
      label: 'Unassigned',
      rawRef: null,
      assetId: null,
      rackId: null,
      isResolved: false,
    };
  }
  const trimmed = ref.trim();
  const uuid = extractAssetUuid(trimmed);
  const record = lookupRecord(trimmed, assetNameMap);
  if (record) {
    const label = record.name.trim() || record.hostname?.trim() || trimmed;
    return {
      label,
      rawRef: trimmed,
      assetId: record.id,
      rackId: record.rackId ?? null,
      isResolved: true,
    };
  }
  if (uuid && trimmed.toLowerCase().startsWith('asset:')) {
    return {
      label: `Asset ${uuid.slice(0, 8)}…`,
      rawRef: trimmed,
      assetId: uuid,
      rackId: null,
      isResolved: false,
    };
  }
  return {
    label: trimmed,
    rawRef: trimmed,
    assetId: uuid,
    rackId: null,
    isResolved: false,
  };
}

export function replaceAssetRefsInText(
  text: string,
  assetNameMap: AssetNameMap = {}
): string {
  if (!text) {
    return text;
  }
  return text.replace(ASSET_PREFIX_UUID_RE, (full, uuid: string) => {
    const record = lookupRecord(full, assetNameMap);
    if (record) {
      return record.name.trim() || record.hostname?.trim() || full;
    }
    return `Asset ${uuid.slice(0, 8)}…`;
  });
}
