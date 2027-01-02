import { create } from 'zustand';

export type IncidentWarRoomTab =
  | 'overview'
  | 'alerts'
  | 'blast-radius'
  | 'maintenance';

interface IncidentUiState {
  selectedIncidentId: string | null;
  selectedActivityId: string | null;
  activeWarRoomTab: IncidentWarRoomTab;
  focusedAssetRef: string | null;
  setSelectedIncidentId: (_incidentId: string | null) => void;
  setSelectedActivityId: (_activityId: string | null) => void;
  setActiveWarRoomTab: (_tab: IncidentWarRoomTab) => void;
  setFocusedAssetRef: (_assetRef: string | null) => void;
  jumpToBlastRadiusNode: (_assetRef: string) => void;
  resetTransientState: () => void;
}

export const useIncidentStore = create<IncidentUiState>((set) => ({
  selectedIncidentId: null,
  selectedActivityId: null,
  activeWarRoomTab: 'overview',
  focusedAssetRef: null,
  setSelectedIncidentId: (selectedIncidentId) => set({ selectedIncidentId }),
  setSelectedActivityId: (selectedActivityId) => set({ selectedActivityId }),
  setActiveWarRoomTab: (activeWarRoomTab) => set({ activeWarRoomTab }),
  setFocusedAssetRef: (focusedAssetRef) => set({ focusedAssetRef }),
  jumpToBlastRadiusNode: (focusedAssetRef) =>
    set({ activeWarRoomTab: 'blast-radius', focusedAssetRef }),
  resetTransientState: () =>
    set({
      selectedIncidentId: null,
      selectedActivityId: null,
      activeWarRoomTab: 'overview',
      focusedAssetRef: null,
    }),
}));
