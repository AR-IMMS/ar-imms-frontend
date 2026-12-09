import type { DrawerSectionTab } from '../lib/constant';
import type { RoomMapCell } from '@/types/asset-topology';
import type {
  AssetApiQrMapping,
  AssetQrTargetType,
  RackRotation,
  RackTopologyResult,
} from '@/types/assets';

export type AssetPanelType = 'site' | 'room' | 'rack' | 'node' | null;

export type SiteModalState = {
  isOpen: boolean;
  mode: 'create' | 'edit';
  siteId?: string | null;
} | null;

export type RoomModalState = {
  isOpen: boolean;
  mode: 'create' | 'edit';
  siteId: string;
  roomId?: string | null;
} | null;

export type RetireRoomModalState = {
  roomId: string;
  roomName: string;
  activeRackCount: number;
} | null;

export type CreateEditRackModalState = {
  isOpen: boolean;
  rackId?: string | null;
  roomId?: string | null;
  defaultCoords?: { column: number; row: number } | null;
} | null;

export type RelocateRackModalState = {
  isOpen: boolean;
  rackId: string;
} | null;

export type AssetModalState = {
  isOpen: boolean;
  mode: 'create' | 'edit';
  assetId?: string | null;
} | null;

export type AssignNodeModalState = {
  nodeId: string;
  rackId: string;
  isMove?: boolean;
  isRetired?: boolean;
  currentPlacement?: { rackId: string; uPosition: number } | null;
} | null;

export type LifecycleModalState = {
  entityType: 'room' | 'rack' | 'node';
  entityId: string;
  action:
    | 'activate'
    | 'retire'
    | 'unplace-rack'
    | 'retire-rack'
    | 'unretire-rack'
    | 'unmap-node'
    | 'retire-node'
    | 'unretire-node'
    | 'unretire-room';
  displayName: string;
  isPlaced?: boolean;
  placedNodeCount?: number;
  roomId?: string | null;
  siteId?: string | null;
} | null;

export type PurgeEntityType = 'site' | 'room' | 'rack' | 'node';

export type PurgeModalState = {
  entityType: PurgeEntityType;
  entityId: string;
  displayName: string;
  siteId?: string | null;
  activeRackCount?: number;
  isPlaced?: boolean;
  placedNodeCount?: number;
  isMaintenance?: boolean;
  hasPendingOp?: boolean;
} | null;

export interface ConfirmMoveTargetCoords {
  siteCode: string | null;
  roomCode: string | null;
  rowCode: string | null;
  positionCode: string | null;
  rackId?: string | null;
  rackName?: string | null;
  siteId?: string | null;
  siteName?: string | null;
  roomId?: string | null;
  roomName?: string | null;
  column?: number | null;
  row?: number | null;
  rotation?: RackRotation | null;
  uPosition?: number | null;
  isUnplace?: boolean;
  isUnmap?: boolean;
}

export type ConfirmMoveModalState = {
  assetType: 'rack' | 'node';
  assetId: string | null;
  targetCoords: ConfirmMoveTargetCoords;
  onConfirm: () => void | Promise<void>;
} | null;

export type DraggedAssetState = {
  type: 'room' | 'rack' | 'node';
  id: string;
  origin: 'drawer' | 'canvas';
  isRetired?: boolean;
  sourceSiteId?: string | null;
  sourceRoomId?: string | null;
  sourceRackId?: string | null;
  roomName?: string | null;
  currentRotation?: RackRotation;
  currentUPosition?: number | null;
} | null;

export interface AssetStoreState {
  selectedSiteId: string | null;
  selectedRoomId: string | null;
  selectedRackId: string | null;
  selectedAssetId: string | null;

  /** @deprecated Legacy code-based filter kept temporarily for unmigrated views */
  selectedSiteCode: string | null;
  /** @deprecated Legacy code-based filter kept temporarily for unmigrated views */
  selectedRoomCode: string | null;
  /** @deprecated Legacy code-based selection kept temporarily for unmigrated views */
  selectedNodeCode: string | null;

  activePanelType: AssetPanelType;
  isUnmappedDrawerOpen: boolean;
  activeDrawerSection: DrawerSectionTab;

  roomEtags: Record<string, string>;
  isWalkwayEditMode: boolean;
  draftWalkwayCells: RoomMapCell[] | null;

  /** @deprecated Cached legacy topology data kept temporarily for unmigrated views */
  topologyData: RackTopologyResult[];
  /** @deprecated Kept temporarily for unmigrated views */
  loadingStates: {
    topology: boolean;
    telemetry: boolean;
  };
  /** @deprecated Kept temporarily for unmigrated views */
  errorStates: {
    topology: boolean;
    telemetry: boolean;
  };

  siteModalState: SiteModalState;
  roomModalState: RoomModalState;
  retireRoomModalState: RetireRoomModalState;
  createEditRackModal: CreateEditRackModalState;
  relocateRackModalState: RelocateRackModalState;
  assetModalState: AssetModalState;
  lifecycleModalState: LifecycleModalState;
  purgeModalState: PurgeModalState;
  assignNodeModalState: AssignNodeModalState;
  confirmMoveModalState: ConfirmMoveModalState;
  pendingLifecycleOpsOpen: boolean;
  qrLookupModalOpen: boolean;
  qrMappings: Record<string, AssetApiQrMapping>;

  draggedAsset: DraggedAssetState;
  dragOverGridCell: { row: number; col: number } | null;
  dragOverRackId: string | null;

  setSelectedSiteId: (_siteId: string | null) => void;
  setSelectedRoomId: (_roomId: string | null, _siteId?: string | null) => void;
  setSelectedRackId: (_rackId: string | null) => void;
  setSelectedAssetId: (_assetId: string | null) => void;
  resetSelection: () => void;

  /** @deprecated Use setSelectedSiteId instead */
  setSelectedSiteCode: (_siteCode: string | null) => void;
  /** @deprecated Use setSelectedRoomId instead */
  setSelectedRoomCode: (_roomCode: string | null) => void;
  /** @deprecated Use setSelectedAssetId instead */
  setSelectedNodeCode: (_nodeCode: string | null) => void;

  setActivePanelType: (_type: AssetPanelType) => void;
  setIsUnmappedDrawerOpen: (_isOpen: boolean) => void;
  setActiveDrawerSection: (_section: DrawerSectionTab) => void;

  setRoomEtag: (_roomId: string, _etag: string) => void;
  setRoomEtags: (_entries: Record<string, string>) => void;
  clearRoomEtag: (_roomId: string) => void;
  setIsWalkwayEditMode: (_active: boolean) => void;
  setDraftWalkwayCells: (_cells: RoomMapCell[] | null) => void;

  /** @deprecated Kept temporarily for unmigrated views */
  setTopologyData: (_data: RackTopologyResult[]) => void;
  /** @deprecated Use resetSelection instead */
  resetFilters: () => void;

  setSiteModalState: (_state: SiteModalState) => void;
  setRoomModalState: (_state: RoomModalState) => void;
  setRetireRoomModalState: (_state: RetireRoomModalState) => void;
  setCreateEditRackModal: (_state: CreateEditRackModalState) => void;
  setRelocateRackModalState: (_state: RelocateRackModalState) => void;
  setAssetModalState: (_state: AssetModalState) => void;
  setLifecycleModalState: (_state: LifecycleModalState) => void;
  setPurgeModalState: (_state: PurgeModalState) => void;
  setAssignNodeModalState: (_state: AssignNodeModalState) => void;
  setConfirmMoveModalState: (_state: ConfirmMoveModalState) => void;
  setPendingLifecycleOpsOpen: (_isOpen: boolean) => void;
  setQrLookupModalOpen: (_isOpen: boolean) => void;
  setQrMapping: (_mapping: AssetApiQrMapping) => void;
  removeQrMapping: (_targetType: AssetQrTargetType, _targetId: string) => void;

  setDraggedAsset: (_asset: DraggedAssetState) => void;
  setDragOverGridCell: (_cell: { row: number; col: number } | null) => void;
  setDragOverRackId: (_rackId: string | null) => void;
}
