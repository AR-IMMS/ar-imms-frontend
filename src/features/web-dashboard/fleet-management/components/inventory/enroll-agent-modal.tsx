'use client';

import { useMemo, useState } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useAssetListQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import { useCreateFleetInvitationMutation } from '@/hooks/fleet/use-fleet-inventory-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import {
  type EnrollmentEligibilityResult,
  evaluateOrdinaryEnrollEligibility,
} from '../../lib/fleet-enrollment-eligibility';
import { FLEET_ASSET_NODES_PAGE_SIZE } from '../../lib/fleet-ui-constants';
import { createFleetIdempotencyKey } from '../../lib/fleet-utils';
import { useFleetStore } from '../../hooks/useFleetStore';
import { EnrollConfirmStep } from './enroll-confirm-step';
import { EnrollNodePicker } from './enroll-node-picker';
import { EnrollTokenResult } from './enroll-token-result';

type EnrollStep = 'select' | 'confirm' | 'result';

function EnrollAgentModalBody({ onClose }: { onClose: () => void }) {
  const sessionInvitations = useFleetStore((s) => s.sessionInvitations);
  const addSessionInvitation = useFleetStore((s) => s.addSessionInvitation);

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

  const rackNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const rack of racksQuery.data?.data ?? []) {
      map.set(rack.id, rack.name);
    }
    return map;
  }, [racksQuery.data?.data]);

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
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
    if (!selectedNode) {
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

  const mutationErrorMessage = createInvitation.isError
    ? isApiError(createInvitation.error)
      ? createInvitation.error.message
      : 'Failed to generate enrollment invitation.'
    : null;

  const stepIndex = step === 'select' ? 1 : step === 'confirm' ? 2 : 3;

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
        ) : step === 'confirm' && selectedNode ? (
          <EnrollConfirmStep
            mode="ordinary"
            nodeName={selectedNode.name}
            nodeId={selectedNode.id}
            placementLabel={placementLabel}
            isPending={createInvitation.isPending}
            errorMessage={mutationErrorMessage}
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
            defaultMode="install"
            onSelectInvitation={setSelectedInvitationId}
            onEnrollAnother={handleResetForAnother}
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
