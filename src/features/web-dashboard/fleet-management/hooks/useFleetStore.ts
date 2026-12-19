'use client';

import { create } from 'zustand';
import type { FleetComposerGraph } from '@/types/fleet-config';
import type { FleetPreservedRawBlocks } from '../lib/fleet-composer-yaml-sync';

export interface EnrollModalState {
  isOpen: boolean;
  prefillNodeId?: string;
  targetAgentId?: string;
}

export interface RawYamlModalState {
  isOpen: boolean;
  initialYaml?: string;
  initialDescription?: string;
  sourceNote?: string;
}

export interface ComposerModalState {
  isOpen: boolean;
  initialGraph?: FleetComposerGraph;
  initialPreservedBlocks?: FleetPreservedRawBlocks;
  initialDescription?: string;
  sourceNote?: string;
  omittedWarnings?: string[];
}

export interface SessionFleetInvitation {
  invitation_id: string;
  invitation_token?: string;
  node_id: string;
  node_name?: string;
  target_agent_id?: string;
  status?: string;
  expires_at?: string;
  created_at: string;
}

export interface ActiveFleetOperation {
  operationId: string;
  type: 'RESTART' | 'BINARY_UPGRADE';
  agentId: string;
  targetVersion?: string;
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
  updateSessionInvitationStatus: (
    _invitationId: string,
    _status: string
  ) => void;

  activeOperation: ActiveFleetOperation | null;
  setActiveOperation: (_op: ActiveFleetOperation | null) => void;

  selectedRevisionId: string | null;
  setSelectedRevisionId: (_revisionId: string | null) => void;

  selectedDeploymentId: string | null;
  setSelectedDeploymentId: (_deploymentId: string | null) => void;

  selectedPolicyId: string | null;
  setSelectedPolicyId: (_policyId: string | null) => void;

  /** Hand-off to Phase 4 `/fleet/deployments` (bulk deploy of a revision). */
  selectedDeployRevisionId: string | null;
  setSelectedDeployRevisionId: (_revisionId: string | null) => void;

  rawYamlModalState: RawYamlModalState;
  openRawYamlModal: (_opts?: Omit<RawYamlModalState, 'isOpen'>) => void;
  closeRawYamlModal: () => void;

  composerModalState: ComposerModalState;
  openComposerModal: (_opts?: Omit<ComposerModalState, 'isOpen'>) => void;
  closeComposerModal: () => void;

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
  updateSessionInvitationStatus: (invitationId, status) =>
    set((state) => ({
      sessionInvitations: state.sessionInvitations.map((item) =>
        item.invitation_id === invitationId ? { ...item, status } : item
      ),
    })),

  activeOperation: null,
  setActiveOperation: (activeOperation) => set({ activeOperation }),

  selectedRevisionId: null,
  setSelectedRevisionId: (selectedRevisionId) => set({ selectedRevisionId }),

  selectedDeploymentId: null,
  setSelectedDeploymentId: (selectedDeploymentId) =>
    set({ selectedDeploymentId }),

  selectedPolicyId: null,
  setSelectedPolicyId: (selectedPolicyId) => set({ selectedPolicyId }),

  selectedDeployRevisionId: null,
  setSelectedDeployRevisionId: (selectedDeployRevisionId) =>
    set({ selectedDeployRevisionId }),

  rawYamlModalState: { isOpen: false },
  openRawYamlModal: (opts) =>
    set({ rawYamlModalState: { isOpen: true, ...opts } }),
  closeRawYamlModal: () => set({ rawYamlModalState: { isOpen: false } }),

  composerModalState: { isOpen: false },
  openComposerModal: (opts) =>
    set({ composerModalState: { isOpen: true, ...opts } }),
  closeComposerModal: () => set({ composerModalState: { isOpen: false } }),

  resetTransientState: () =>
    set({
      selectedRevisionId: null,
      selectedDeploymentId: null,
      selectedPolicyId: null,
      rawYamlModalState: { isOpen: false },
      composerModalState: { isOpen: false },
      selectedAgentId: null,
      enrollModalState: { isOpen: false },
      activeOperation: null,
    }),
}));
