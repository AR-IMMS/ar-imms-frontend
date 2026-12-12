import type {
  AssetApiAsset,
  AssetApiQrMapping,
  AssetApiQrResolution,
  AssetApiRack,
  AssetApiReference,
  AssetQrTargetType,
  LabelFormat,
  MarkerTargetType,
} from '@/types/assets';
import {
  LABEL_EXPORT_FILENAME_PREFIX,
  LABEL_EXPORT_FORMAT_META,
} from '../constant';

export function toApiQrTargetType(
  type: MarkerTargetType | AssetQrTargetType
): AssetQrTargetType {
  return type === 'node' ? 'asset' : type;
}

export function buildQrTargetKey(
  targetType: AssetQrTargetType,
  targetId: string
): string {
  return `${targetType}:${targetId}`;
}

export function buildLabelExportFilename(
  format: LabelFormat,
  customStem?: string
): string {
  const meta = LABEL_EXPORT_FORMAT_META[format];
  const stem = customStem?.trim() || LABEL_EXPORT_FILENAME_PREFIX;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `${stem}-${stamp}.${meta.extension}`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerDataUrlDownload(
  dataUrl: string,
  filename: string
): void {
  const anchor = document.createElement('a');
  anchor.href = dataUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export function isQrTargetTypeRack(
  resolution: AssetApiQrResolution
): resolution is AssetApiQrResolution & {
  target_type: 'rack';
  target: AssetApiRack;
} {
  return resolution.target_type === 'rack';
}

export function isQrTargetTypeAsset(
  resolution: AssetApiQrResolution
): resolution is AssetApiQrResolution & {
  target_type: 'asset';
  target: AssetApiReference;
} {
  return resolution.target_type === 'asset';
}

export function toggleIdWithLimit(
  prev: Set<string>,
  id: string,
  otherSize: number,
  maxTotal: number
): Set<string> {
  const next = new Set(prev);
  if (next.has(id)) {
    next.delete(id);
    return next;
  }
  if (prev.size + otherSize >= maxTotal) {
    return prev;
  }
  next.add(id);
  return next;
}

export function collectVisibleSelection(
  rackIds: Set<string>,
  assetIds: Set<string>,
  racks: AssetApiRack[],
  nodes: AssetApiAsset[],
  includeRacks: boolean,
  includeNodes: boolean,
  maxTotal: number
): { rackIds: Set<string>; assetIds: Set<string> } {
  const nextRacks = new Set(rackIds);
  const nextAssets = new Set(assetIds);
  let left = maxTotal - (nextRacks.size + nextAssets.size);

  if (includeRacks) {
    for (const r of racks) {
      if (left <= 0) break;
      if (!nextRacks.has(r.id)) {
        nextRacks.add(r.id);
        left -= 1;
      }
    }
  }
  if (includeNodes) {
    for (const n of nodes) {
      if (left <= 0) break;
      if (!nextAssets.has(n.id)) {
        nextAssets.add(n.id);
        left -= 1;
      }
    }
  }

  return { rackIds: nextRacks, assetIds: nextAssets };
}

export function buildSelectedExportItems(
  allRacks: AssetApiRack[],
  allNodes: AssetApiAsset[],
  selectedRackIds: Set<string>,
  selectedAssetIds: Set<string>,
  qrMappings: Record<string, AssetApiQrMapping>
) {
  return [
    ...allRacks
      .filter((r) => selectedRackIds.has(r.id))
      .map((r) => ({
        type: 'rack' as const,
        id: r.id,
        name: r.name,
        hasSessionQr: Boolean(
          qrMappings[buildQrTargetKey('rack', r.id)]?.active
        ),
        isRetired: r.status === 'RETIRED',
      })),
    ...allNodes
      .filter((n) => selectedAssetIds.has(n.id))
      .map((n) => ({
        type: 'asset' as const,
        id: n.id,
        name: n.name,
        hasSessionQr: Boolean(
          qrMappings[buildQrTargetKey('asset', n.id)]?.active
        ),
        isRetired: n.lifecycle_state === 'RETIRED',
      })),
  ];
}

export function filterVisibleRacks(
  racks: AssetApiRack[],
  showRetired: boolean,
  query: string
): AssetApiRack[] {
  return racks.filter(
    (r) =>
      (showRetired || r.status !== 'RETIRED') &&
      (!query ||
        r.name.toLowerCase().includes(query) ||
        (r.location_label ?? '').toLowerCase().includes(query))
  );
}

export function filterVisibleNodes(
  nodes: AssetApiAsset[],
  showRetired: boolean,
  query: string
): AssetApiAsset[] {
  return nodes.filter(
    (n) =>
      (showRetired || n.lifecycle_state !== 'RETIRED') &&
      (!query ||
        n.name.toLowerCase().includes(query) ||
        (n.manufacturer_serial_number ?? '').toLowerCase().includes(query))
  );
}
