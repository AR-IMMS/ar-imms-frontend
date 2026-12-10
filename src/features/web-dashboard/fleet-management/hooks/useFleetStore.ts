'use client';

import { create } from 'zustand';

export interface EnrollModalState {
  isOpen: boolean;
  prefillNodeId?: string;
  targetAgentId?: string;
}

export interface SessionFleetInvitation {
  invitation_id: string;
  invitation_token: string;
  node_id: string;
  node_name?: string;
  target_agent_id?: string;
  expires_at: string;
  created_at: string;
}

interface FleetStoreState {
  selectedAgentId: string | null;
  setSelectedAgentId: (_agentId: string | null) => void;

  selectedBulkAgentIds: string[];
  toggleBulkAgentId: (_agentId: string) => void;
  setSelectedBulkAgentIds: (_agentIds: string[]) => void;
  clearBulkAgentIds: () => void;

  enrollModalState: EnrollModalState;
  openEnrollModal: (_opts?: {
    prefillNodeId?: string;
    targetAgentId?: string;
  }) => void;
  closeEnrollModal: () => void;

  sessionInvitations: SessionFleetInvitation[];
  addSessionInvitation: (_item: SessionFleetInvitation) => void;

  resetTransientState: () => void;
}

const MAX_SESSION_INVITATIONS = 10;

export const useFleetStore = create<FleetStoreState>((set) => ({
  selectedAgentId: null,
  setSelectedAgentId: (agentId) => set({ selectedAgentId: agentId }),

  selectedBulkAgentIds: [],
  toggleBulkAgentId: (agentId) =>
    set((state) => {
      const exists = state.selectedBulkAgentIds.includes(agentId);
      return {
        selectedBulkAgentIds: exists
          ? state.selectedBulkAgentIds.filter((id) => id !== agentId)
          : [...state.selectedBulkAgentIds, agentId],
      };
    }),
  setSelectedBulkAgentIds: (agentIds) =>
    set({ selectedBulkAgentIds: agentIds }),
  clearBulkAgentIds: () => set({ selectedBulkAgentIds: [] }),

  enrollModalState: { isOpen: false },
  openEnrollModal: (opts) =>
    set({
      enrollModalState: {
        isOpen: true,
        ...(opts?.prefillNodeId ? { prefillNodeId: opts.prefillNodeId } : {}),
        ...(opts?.targetAgentId ? { targetAgentId: opts.targetAgentId } : {}),
      },
    }),
  closeEnrollModal: () => set({ enrollModalState: { isOpen: false } }),

  sessionInvitations: [],
  addSessionInvitation: (item) =>
    set((state) => ({
      sessionInvitations: [
        item,
        ...state.sessionInvitations.filter(
          (existing) => existing.invitation_id !== item.invitation_id
        ),
      ].slice(0, MAX_SESSION_INVITATIONS),
    })),

  resetTransientState: () =>
    set({
      selectedAgentId: null,
      enrollModalState: { isOpen: false },
    }),
}));
