'use client';

import { useMemo, useState } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useAssetListQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import { useCreateFleetInvitationMutation } from '@/hooks/fleet/use-fleet-inventory-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { useFleetStore } from '../../hooks/useFleetStore';
import { useInvitationExpiryClock } from '../../hooks/useInvitationExpiryClock';
import {
  type EnrollmentEligibilityResult,
  evaluateOrdinaryEnrollEligibility,
} from '../../lib/fleet-enrollment-eligibility';
import {
  filterInvitationsForNode,
  findActivePendingInvitation,
} from '../../lib/fleet-invitation-utils';
import {
  FLEET_ASSET_NODES_PAGE_SIZE,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { createFleetIdempotencyKey } from '../../lib/fleet-utils';
import { EnrollConfirmStep } from './enroll-confirm-step';
import { EnrollNodePicker } from './enroll-node-picker';
import { EnrollTokenResult } from './enroll-token-result';

type EnrollStep = 'select' | 'confirm' | 'result';

function EnrollAgentModalBody({ onClose }: { onClose: () => void }) {
  const sessionInvitations = useFleetStore((s) => s.sessionInvitations);
  const addSessionInvitation = useFleetStore((s) => s.addSessionInvitation);
  const nowMs = useInvitationExpiryClock(sessionInvitations);

  const [step, setStep] = useState<EnrollStep>('select');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [eligibilityResult, setEligibilityResult] =
    useState<EnrollmentEligibilityResult | null>(null);
  const [selectedInvitationId, setSelectedInvitationId] = useState<
    string | null
  >(null);

  const nodesQuery = useAssetListQuery(
    { asset_type: 'NODE', page_size: FLEET_ASSET_NODES_PAGE_SIZE },
    true,
    { suppressErrorToast: true }
  );
  const racksQuery = useRackListQuery({}, true, { suppressErrorToast: true });
  const createInvitation = useCreateFleetInvitationMutation();

  const nodes = useMemo(
    () => nodesQuery.data?.data ?? [],
    [nodesQuery.data?.data]
  );
  const rackNameById = useMemo(
    () =>
      new Map(
        (racksQuery.data?.data ?? []).map((rack) => [rack.id, rack.name])
      ),
    [racksQuery.data?.data]
  );
  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );
  const selectedNodePending = useMemo(
    () =>
      selectedNode
        ? findActivePendingInvitation(
            filterInvitationsForNode(sessionInvitations, selectedNode.id),
            nowMs
          )
        : null,
    [nowMs, selectedNode, sessionInvitations]
  );

  const placementLabel = selectedNode?.current_placement
    ? `${
        rackNameById.get(selectedNode.current_placement.rack_id) ??
        selectedNode.current_placement.rack_id.slice(0, 8)
      } · U${selectedNode.current_placement.u_position}`
    : 'Unplaced';

  const activeInvitation = useMemo(() => {
    if (selectedInvitationId) {
      return (
        sessionInvitations.find(
          (item) => item.invitation_id === selectedInvitationId
        ) ??
        sessionInvitations[0] ??
        null
      );
    }
    return sessionInvitations[0] ?? null;
  }, [selectedInvitationId, sessionInvitations]);

  function handleSelectNode(nodeId: string) {
    setSelectedNodeId(nodeId);
    setEligibilityResult(null);
  }

  function handleContinue() {
    const result = evaluateOrdinaryEnrollEligibility(selectedNode);
    setEligibilityResult(result);
    if (result.eligible) {
      createInvitation.reset();
      setStep('confirm');
    }
  }

  function handleConfirmGenerate() {
    if (!selectedNode || selectedNodePending) {
      return;
    }

    const idempotencyKey = createFleetIdempotencyKey();
    createInvitation.mutate(
      {
        payload: { node_id: selectedNode.id },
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
            node_id: created.node_id ?? selectedNode.id,
            node_name: selectedNode.name,
            status: created.status,
            ...(created.expires_at ? { expires_at: created.expires_at } : {}),
            created_at: new Date().toISOString(),
          });
          setSelectedInvitationId(created.invitation_id);
          setStep('result');
        },
      }
    );
  }

  function handleResetForAnother() {
    setSelectedNodeId(null);
    setEligibilityResult(null);
    createInvitation.reset();
    setStep('select');
  }

  function handleViewPending(invitationId: string) {
    setSelectedInvitationId(invitationId);
    setStep('result');
  }

  const mutationErrorMessage = createInvitation.isError
    ? isApiError(createInvitation.error)
      ? createInvitation.error.message
      : 'Failed to generate enrollment invitation.'
    : null;

  const stepIndex = step === 'select' ? 1 : step === 'confirm' ? 2 : 3;
  const pendingReason = selectedNodePending
    ? 'An active pending token already exists for this node. Cancel it before generating a new one.'
    : null;

  return (
    <ModalLayout
      title="Enroll Agent"
      maxWidth="max-w-[720px]"
      isPending={createInvitation.isPending}
      onClose={onClose}
    >
      <div className="custom-scrollbar space-y-4 overflow-y-auto p-6">
        <ol
          aria-label="Enrollment steps"
          className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
        >
          {(
            [
              { num: 1, label: 'Select Node' },
              { num: 2, label: 'Confirm' },
              { num: 3, label: 'Invitation Ready' },
            ] as const
          ).map((item, idx) => {
            const active = stepIndex === item.num;
            const complete = stepIndex > item.num;
            return (
              <li key={item.num} className="flex items-center gap-2">
                {idx > 0 ? (
                  <span aria-hidden="true" className="text-border">
                    /
                  </span>
                ) : null}
                <span
                  className={
                    active
                      ? 'font-semibold text-foreground'
                      : complete
                        ? 'text-primary'
                        : 'text-muted-foreground'
                  }
                >
                  {item.num}. {item.label}
                </span>
              </li>
            );
          })}
        </ol>

        {step === 'select' ? (
          <div className="space-y-3">
            {selectedNode && selectedNodePending ? (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber/40 bg-amber/10 px-3.5 py-2.5 text-xs text-amber"
              >
                <span>
                  Node{' '}
                  <span className="font-semibold">{selectedNode.name}</span>{' '}
                  already has an active pending token (expires{' '}
                  <span className="font-mono tabular-nums">
                    {formatFleetTimestamp(selectedNodePending.expires_at)}
                  </span>
                  ).
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleViewPending(selectedNodePending.invitation_id)
                  }
                  className="shrink-0 cursor-pointer rounded border border-amber/40 bg-surface-1 px-2.5 py-1 font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  View active pending token
                </button>
              </div>
            ) : null}
            <EnrollNodePicker
              nodes={nodes}
              rackNameById={rackNameById}
              isLoading={nodesQuery.isLoading}
              error={nodesQuery.error}
              selectedNodeId={selectedNodeId}
              eligibilityResult={eligibilityResult}
              onSelectNode={handleSelectNode}
              onRetry={() => void nodesQuery.refetch()}
              onCancel={onClose}
              onContinue={handleContinue}
            />
          </div>
        ) : step === 'confirm' && selectedNode ? (
          <EnrollConfirmStep
            mode="ordinary"
            nodeName={selectedNode.name}
            nodeId={selectedNode.id}
            placementLabel={placementLabel}
            isPending={createInvitation.isPending}
            errorMessage={mutationErrorMessage}
            confirmDisabledReason={pendingReason}
            onViewActivePending={
              selectedNodePending
                ? () => handleViewPending(selectedNodePending.invitation_id)
                : undefined
            }
            backLabel="Back"
            confirmLabel="Generate Token"
            onBack={() => {
              createInvitation.reset();
              setStep('select');
            }}
            onConfirm={handleConfirmGenerate}
          />
        ) : activeInvitation ? (
          <EnrollTokenResult
            activeInvitation={activeInvitation}
            sessionInvitations={sessionInvitations}
            flow="enroll"
            nowMs={nowMs}
            alwaysShowHistory={sessionInvitations.length > 0}
            onSelectInvitation={setSelectedInvitationId}
            onGenerateNew={handleResetForAnother}
            generateNewLabel="Enroll another"
            onDone={onClose}
          />
        ) : null}
      </div>
    </ModalLayout>
  );
}

export function EnrollAgentModal() {
  const isOpen = useFleetStore((s) => s.enrollModalState.isOpen);
  const closeEnrollModal = useFleetStore((s) => s.closeEnrollModal);

  if (!isOpen) {
    return null;
  }

  return <EnrollAgentModalBody onClose={closeEnrollModal} />;
}
