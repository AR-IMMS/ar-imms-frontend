import { create } from 'zustand';
import { buildQrTargetKey } from '../lib/utils/qr-label';
import type { AssetStoreState } from './asset-store.types';

export type {
  AssetModalState,
  AssetPanelType,
  AssetStoreState,
  AssignNodeModalState,
  ConfirmMoveModalState,
  ConfirmMoveTargetCoords,
  CreateEditRackModalState,
  DraggedAssetState,
  LifecycleModalState,
  PurgeEntityType,
  PurgeModalState,
  RelocateRackModalState,
  RetireRoomModalState,
  RoomModalState,
  SiteModalState,
} from './asset-store.types';

export const useAssetStore = create<AssetStoreState>()((set) => ({
  // Canonical Selection State
  selectedSiteId: null,
  selectedRoomId: null,
  selectedRackId: null,
  selectedAssetId: null,

  // Deprecated Selection State
  selectedSiteCode: null,
  selectedRoomCode: null,
  selectedNodeCode: null,

  activePanelType: null,
  isUnmappedDrawerOpen: false,
  activeDrawerSection: 'unmapped',

  // ETag & Walkway Editor State
  roomEtags: {},
  isWalkwayEditMode: false,
  draftWalkwayCells: null,

  // Deprecated Topology State
  topologyData: [],
  loadingStates: {
    topology: false,
    telemetry: false,
  },
  errorStates: {
    topology: false,
    telemetry: false,
  },

  // Modal initial states
  siteModalState: null,
  roomModalState: null,
  retireRoomModalState: null,
  createEditRackModal: null,
  relocateRackModalState: null,
  assetModalState: null,
  lifecycleModalState: null,
  purgeModalState: null,
  assignNodeModalState: null,
  confirmMoveModalState: null,
  pendingLifecycleOpsOpen: false,
  qrLookupModalOpen: false,
  qrMappings: {},

  // DND initial states
  draggedAsset: null,
  dragOverGridCell: null,
  dragOverRackId: null,

  // Canonical v1 Selection Actions
  setSelectedSiteId: (siteId) =>
    set({
      selectedSiteId: siteId,
      selectedRoomId: null,
      selectedRackId: null,
      selectedAssetId: null,
      selectedNodeCode: null,
      isWalkwayEditMode: false,
      draftWalkwayCells: null,
      activePanelType: siteId ? 'site' : null,
    }),

  setSelectedRoomId: (roomId, siteId) =>
    set((state) => ({
      selectedSiteId: siteId !== undefined ? siteId : state.selectedSiteId,
      selectedRoomId: roomId,
      selectedRackId: null,
      selectedAssetId: null,
      selectedNodeCode: null,
      isWalkwayEditMode: false,
      draftWalkwayCells: null,
      activePanelType: roomId ? 'room' : null,
    })),

  setSelectedRackId: (rackId) => set({ selectedRackId: rackId }),
  setSelectedAssetId: (assetId) => set({ selectedAssetId: assetId }),

  resetSelection: () =>
    set({
      selectedSiteId: null,
      selectedRoomId: null,
      selectedRackId: null,
      selectedAssetId: null,
      selectedSiteCode: null,
      selectedRoomCode: null,
      selectedNodeCode: null,
      activePanelType: null,
      isWalkwayEditMode: false,
      draftWalkwayCells: null,
    }),

  // Deprecated Selection Setters
  setSelectedSiteCode: (siteCode) =>
    set({
      selectedSiteCode: siteCode,
      selectedRoomCode: null,
      selectedRackId: null,
      selectedNodeCode: null,
      activePanelType: siteCode ? 'site' : null,
    }),

  setSelectedRoomCode: (roomCode) =>
    set({
      selectedRoomCode: roomCode,
      selectedRackId: null,
      selectedNodeCode: null,
      activePanelType: null,
    }),

  setSelectedNodeCode: (nodeCode) => set({ selectedNodeCode: nodeCode }),

  setActivePanelType: (type) => set({ activePanelType: type }),

  setIsUnmappedDrawerOpen: (isOpen) => set({ isUnmappedDrawerOpen: isOpen }),
  setActiveDrawerSection: (section) => set({ activeDrawerSection: section }),

  // ETag & Walkway Editor Actions
  setRoomEtag: (roomId, etag) =>
    set((state) => {
      const normalizedId = roomId.trim();
      if (!normalizedId || state.roomEtags[normalizedId] === etag) {
        return {};
      }
      return {
        roomEtags: {
          ...state.roomEtags,
          [normalizedId]: etag,
        },
      };
    }),

  setRoomEtags: (entries) =>
    set((state) => {
      let hasChanges = false;
      const next = { ...state.roomEtags };

      for (const [roomId, etag] of Object.entries(entries)) {
        const normalizedId = roomId.trim();
        if (normalizedId && etag && next[normalizedId] !== etag) {
          next[normalizedId] = etag;
          hasChanges = true;
        }
      }

      return hasChanges ? { roomEtags: next } : {};
    }),

  clearRoomEtag: (roomId) =>
    set((state) => {
      const normalizedId = roomId.trim();
      if (!normalizedId || !(normalizedId in state.roomEtags)) {
        return {};
      }
      const next = { ...state.roomEtags };
      delete next[normalizedId];
      return { roomEtags: next };
    }),

  setIsWalkwayEditMode: (active) =>
    set((state) => ({
      isWalkwayEditMode: active,
      draftWalkwayCells: active ? state.draftWalkwayCells : null,
    })),

  setDraftWalkwayCells: (cells) => set({ draftWalkwayCells: cells }),

  setTopologyData: (data) =>
    set((state) => {
      if (
        state.topologyData.length === data.length &&
        state.topologyData.every((item, idx) => item === data[idx])
      ) {
        return {};
      }
      return { topologyData: data };
    }),

  resetFilters: () =>
    set({
      selectedSiteId: null,
      selectedRoomId: null,
      selectedRackId: null,
      selectedAssetId: null,
      selectedSiteCode: null,
      selectedRoomCode: null,
      selectedNodeCode: null,
      activePanelType: null,
      isWalkwayEditMode: false,
      draftWalkwayCells: null,
    }),

  // Modal Actions implementation
  setSiteModalState: (state) => set({ siteModalState: state }),
  setRoomModalState: (state) => set({ roomModalState: state }),
  setRetireRoomModalState: (state) => set({ retireRoomModalState: state }),
  setCreateEditRackModal: (state) => set({ createEditRackModal: state }),
  setRelocateRackModalState: (state) => set({ relocateRackModalState: state }),
  setAssetModalState: (state) => set({ assetModalState: state }),
  setLifecycleModalState: (state) => set({ lifecycleModalState: state }),
  setPurgeModalState: (state) => set({ purgeModalState: state }),
  setAssignNodeModalState: (state) => set({ assignNodeModalState: state }),
  setConfirmMoveModalState: (state) => set({ confirmMoveModalState: state }),
  setPendingLifecycleOpsOpen: (isOpen) =>
    set({ pendingLifecycleOpsOpen: isOpen }),
  setQrLookupModalOpen: (isOpen) => set({ qrLookupModalOpen: isOpen }),
  setQrMapping: (mapping) =>
    set((state) => ({
      qrMappings: {
        ...state.qrMappings,
        [buildQrTargetKey(mapping.target_type, mapping.target_id)]: mapping,
      },
    })),
  removeQrMapping: (targetType, targetId) =>
    set((state) => {
      const key = buildQrTargetKey(targetType, targetId);
      if (!(key in state.qrMappings)) {
        return {};
      }
      const next = { ...state.qrMappings };
      delete next[key];
      return { qrMappings: next };
    }),

  // DND Actions implementation
  setDraggedAsset: (asset) => set({ draggedAsset: asset }),
  setDragOverGridCell: (cell) => set({ dragOverGridCell: cell }),
  setDragOverRackId: (rackId) => set({ dragOverRackId: rackId }),
}));
