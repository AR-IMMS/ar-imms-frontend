import type {
  AssetApiCurrentPlacement,
  AssetApiLifecycleState,
  AssetApiQrResolution,
  AssetApiRack,
  AssetApiRackLocation,
  AssetApiReference,
  AssetApiSingleResponse,
  AssetQrTargetType,
  RackRotation,
} from '@/types/assets';

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as JsonRecord)
    : null;
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function readNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function toRackRotation(value: unknown): RackRotation {
  return value === 90 || value === 180 || value === 270 ? value : 0;
}

function toLifecycleState(value: unknown): AssetApiLifecycleState {
  return value === 'MAINTENANCE' || value === 'RETIRED' ? value : 'ACTIVE';
}

function normalizeRackLocation(
  rawLocation: unknown
): AssetApiRackLocation | null {
  const loc = asRecord(rawLocation);
  if (!loc) return null;

  const roomId = readString(loc.room_id ?? loc.roomId);
  const column = readNumber(loc.column);
  const row = readNumber(loc.row);
  if (!roomId || column === undefined || row === undefined) return null;

  return {
    room_id: roomId,
    column,
    row,
    rotation: toRackRotation(loc.rotation),
  };
}

function normalizeRackTarget(raw: JsonRecord): AssetApiRack {
  return {
    id: readString(raw.id) ?? '',
    name: readString(raw.name) ?? '',
    u_capacity: readNumber(raw.u_capacity ?? raw.uCapacity) ?? 0,
    status: raw.status === 'RETIRED' ? 'RETIRED' : 'ACTIVE',
    location_label: readString(raw.location_label ?? raw.locationLabel) ?? null,
    current_location: normalizeRackLocation(
      raw.current_location ?? raw.currentLocation
    ),
  };
}

function normalizeAssetPlacement(
  rawPlacement: unknown
): AssetApiCurrentPlacement | null {
  const placement = asRecord(rawPlacement);
  if (!placement) return null;

  const rackId = readString(placement.rack_id ?? placement.rackId);
  const uPosition = readNumber(placement.u_position ?? placement.uPosition);
  if (!rackId || uPosition === undefined) return null;

  return { rack_id: rackId, u_position: uPosition };
}

function normalizeAssetTarget(raw: JsonRecord): AssetApiReference {
  const rawType = raw.asset_type ?? raw.assetType;
  const assetType =
    rawType === 'PDU' || rawType === 'COOLING' ? rawType : 'NODE';
  return {
    id: readString(raw.id) ?? '',
    name: readString(raw.name) ?? '',
    asset_type: assetType,
    lifecycle_state: toLifecycleState(
      raw.lifecycle_state ?? raw.lifecycleState
    ),
    current_placement: normalizeAssetPlacement(
      raw.current_placement ?? raw.currentPlacement
    ),
    agent_id: readString(raw.agent_id ?? raw.agentId) ?? null,
  };
}

function normalizeTargetType(value: unknown): AssetQrTargetType {
  return value === 'rack' ? 'rack' : 'asset';
}

export function normalizeQrResolutionResponse(
  response: AssetApiSingleResponse<unknown>
): AssetApiSingleResponse<AssetApiQrResolution> {
  const data = asRecord(response.data) ?? {};
  const targetType = normalizeTargetType(data.target_type ?? data.targetType);
  const targetId = readString(data.target_id ?? data.targetId) ?? '';
  const rawTarget = asRecord(data.target) ?? {};

  const normalizedData: AssetApiQrResolution = {
    target_type: targetType,
    target_id: targetId,
    target:
      targetType === 'rack'
        ? normalizeRackTarget(rawTarget)
        : normalizeAssetTarget(rawTarget),
  };

  return {
    ...response,
    data: normalizedData,
  };
}
