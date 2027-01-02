'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AlertCircle, ArrowUpRight } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import { useAssetQuery, useRackQuery } from '@/hooks/asset/use-asset-queries';
import { useCreateFleetInvitationMutation } from '@/hooks/fleet/use-fleet-inventory-mutations';
import { useFleetAssetAssociationListQuery } from '@/hooks/fleet/use-fleet-inventory-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetAgent } from '@/types/fleet-inventory';
import { useFleetStore } from '../../hooks/useFleetStore';
import { useInvitationExpiryClock } from '../../hooks/useInvitationExpiryClock';
import { evaluateTargetedReEnrollEligibility } from '../../lib/fleet-enrollment-eligibility';
import {
  filterInvitationsForAgent,
  findActivePendingInvitation,
} from '../../lib/fleet-invitation-utils';
import { FLEET_ASSOCIATION_LIST_LIMIT } from '../../lib/fleet-ui-constants';
import { createFleetIdempotencyKey } from '../../lib/fleet-utils';
import { EnrollConfirmStep } from '../inventory/enroll-confirm-step';
import type { MappedNodeInfo } from '../inventory/fleet-inventory-table';
import { EnrollTokenResult } from '../inventory/enroll-token-result';

interface AgentReEnrollModalProps {
  agent: FleetAgent;
  nodeInfo?: MappedNodeInfo;
  onClose: () => void;
}

export function AgentReEnrollModal({
  agent,
  nodeInfo,
  onClose,
}: AgentReEnrollModalProps) {
  const sessionInvitations = useFleetStore((s) => s.sessionInvitations);
  const addSessionInvitation = useFleetStore((s) => s.addSessionInvitation);

  const [selectedInvitationId, setSelectedInvitationId] = useState<
    string | null
  >(null);
  const [showConfirmStep, setShowConfirmStep] = useState(false);

  const associationsQuery = useFleetAssetAssociationListQuery(
    { agent_id: agent.agent_id, limit: FLEET_ASSOCIATION_LIST_LIMIT },
    !agent.node?.id
  );

  const resolvedNodeId = useMemo(() => {
    if (agent.node?.id) {
      return agent.node.id;
    }
    const items = associationsQuery.data?.data ?? [];
    return items[0]?.node_id ?? null;
  }, [agent.node?.id, associationsQuery.data?.data]);

  const assetQuery = useAssetQuery(
    resolvedNodeId ?? '',
    Boolean(resolvedNodeId)
  );
  const asset = assetQuery.data?.data ?? null;
  const rackId = asset?.current_placement?.rack_id ?? '';
  const rackQuery = useRackQuery(rackId, Boolean(rackId));
  const createInvitation = useCreateFleetInvitationMutation();

  const agentInvitations = useMemo(
    () =>
      filterInvitationsForAgent(
        sessionInvitations,
        agent.agent_id,
        resolvedNodeId
      ),
    [agent.agent_id, resolvedNodeId, sessionInvitations]
  );
  const nowMs = useInvitationExpiryClock(agentInvitations);
  const activePendingInvitation = useMemo(
    () => findActivePendingInvitation(agentInvitations, nowMs),
    [agentInvitations, nowMs]
  );

  const isChecking =
    (!agent.node?.id && associationsQuery.isLoading) ||
    (Boolean(resolvedNodeId) && assetQuery.isLoading);

  const assetErrorStatus =
    assetQuery.isError && isApiError(assetQuery.error)
      ? assetQuery.error.status
      : null;

  const eligibility = useMemo(
    () =>
      evaluateTargetedReEnrollEligibility({
        agent,
        nodeId: resolvedNodeId,
        asset,
        assetErrorStatus,
      }),
    [agent, asset, assetErrorStatus, resolvedNodeId]
  );

  const activeInvitation = useMemo(() => {
    if (selectedInvitationId) {
      return (
        agentInvitations.find(
          (item) => item.invitation_id === selectedInvitationId
        ) ??
        activePendingInvitation ??
        agentInvitations[0] ??
        null
      );
    }
    return activePendingInvitation ?? agentInvitations[0] ?? null;
  }, [activePendingInvitation, agentInvitations, selectedInvitationId]);

  const nodeName = asset?.name ?? agent.node?.name ?? nodeInfo?.name ?? 'Node';
  const placementLabel = asset?.current_placement
    ? `${rackQuery.data?.data.name ?? asset.current_placement.rack_id.slice(0, 8)} · U${asset.current_placement.u_position}`
    : 'Unplaced';

  function handleConfirmGenerate() {
    if (!resolvedNodeId || !eligibility.eligible || activePendingInvitation) {
      return;
    }

    const normalizedTargetAgentId = agent.agent_id.toLowerCase();
    const idempotencyKey = createFleetIdempotencyKey();

    createInvitation.mutate(
      {
        payload: {
          node_id: resolvedNodeId,
          target_agent_id: normalizedTargetAgentId,
        },
        idempotencyKey,
      },
      {
        onSuccess: (response) => {
          const created = response.data;
          addSessionInvitation({
            invitation_id: created.invitation_id,
            ...(created.invitation_token
              ? { invitation_token: created.invitation_token }
              : {}),
            node_id: created.node_id ?? resolvedNodeId,
            node_name: nodeName,
            target_agent_id: normalizedTargetAgentId,
            status: created.status,
            ...(created.expires_at ? { expires_at: created.expires_at } : {}),
            created_at: new Date().toISOString(),
          });
          setSelectedInvitationId(created.invitation_id);
          setShowConfirmStep(false);
        },
      }
    );
  }

  const mutationErrorMessage = createInvitation.isError
    ? isApiError(createInvitation.error)
      ? createInvitation.error.message
      : 'Failed to generate re-enrollment invitation.'
    : null;

  const generateNewDisabledReason = activePendingInvitation
    ? 'Cancel the active pending token before generating a new one.'
    : !eligibility.eligible
      ? eligibility.reasons[0]
      : undefined;

  return (
    <ModalLayout
      title="Re-enroll Agent"
      maxWidth="max-w-[720px]"
      isPending={createInvitation.isPending}
      onClose={onClose}
    >
      <div className="custom-scrollbar space-y-4 overflow-y-auto p-6">
        {activeInvitation && !showConfirmStep ? (
          <EnrollTokenResult
            activeInvitation={activeInvitation}
            sessionInvitations={agentInvitations}
            flow="re-enroll"
            nowMs={nowMs}
            alwaysShowHistory
            defaultHistoryOpen
            onSelectInvitation={setSelectedInvitationId}
            onGenerateNew={() => {
              createInvitation.reset();
              setShowConfirmStep(true);
            }}
            generateNewLabel="Generate New Token"
            generateNewDisabled={
              Boolean(activePendingInvitation) ||
              isChecking ||
              !eligibility.eligible
            }
            generateNewDisabledReason={generateNewDisabledReason}
            onDone={onClose}
          />
        ) : isChecking ? (
          <div className="space-y-2.5" aria-busy="true">
            <div className="h-4 w-56 animate-pulse rounded bg-surface-2" />
            <div className="h-10 animate-pulse rounded bg-surface-2" />
            <div className="h-10 animate-pulse rounded bg-surface-2" />
            <div className="h-10 animate-pulse rounded bg-surface-2" />
          </div>
        ) : !eligibility.eligible ? (
          <div className="space-y-4">
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-critical/40 bg-critical/10 p-3.5 text-xs text-critical"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <p className="font-semibold">
                  This agent is not eligible for targeted re-enrollment
                </p>
                <ul className="list-disc space-y-1 pl-4 leading-relaxed">
                  {eligibility.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
                {eligibility.needsAssetManagement ? (
                  <Link
                    href="/assets"
                    className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-2 hover:text-primary"
                  >
                    <span>Open Asset Management</span>
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              {agentInvitations.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setShowConfirmStep(false)}
                  className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Back
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Close
              </button>
            </div>
          </div>
        ) : resolvedNodeId ? (
          <EnrollConfirmStep
            mode="targeted"
            nodeName={nodeName}
            nodeId={resolvedNodeId}
            placementLabel={placementLabel}
            targetAgentId={agent.agent_id.toLowerCase()}
            isPending={createInvitation.isPending}
            errorMessage={mutationErrorMessage}
            confirmDisabledReason={
              activePendingInvitation
                ? 'An active pending token already exists for this agent. Cancel it before generating a new one.'
                : null
            }
            onViewActivePending={
              activePendingInvitation
                ? () => {
                    setSelectedInvitationId(
                      activePendingInvitation.invitation_id
                    );
                    setShowConfirmStep(false);
                  }
                : undefined
            }
            backLabel={agentInvitations.length > 0 ? 'Back' : 'Cancel'}
            confirmLabel="Confirm & Generate Token"
            onBack={() =>
              agentInvitations.length > 0
                ? setShowConfirmStep(false)
                : onClose()
            }
            onConfirm={handleConfirmGenerate}
          />
        ) : null}
      </div>
    </ModalLayout>
  );
}
