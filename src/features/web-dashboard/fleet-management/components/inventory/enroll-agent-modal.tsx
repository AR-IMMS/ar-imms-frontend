'use client';

import { useMemo, useState } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import { useCreateFleetInvitationMutation } from '@/hooks/fleet/use-fleet-inventory-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { createFleetIdempotencyKey } from '../../lib/fleet-utils';
import { useFleetStore } from '../../hooks/useFleetStore';
import { EnrollTokenResult } from './enroll-token-result';

const INPUT_CLASS =
  'h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function EnrollAgentModalBody({ onClose }: { onClose: () => void }) {
  const enrollModalState = useFleetStore((s) => s.enrollModalState);
  const sessionInvitations = useFleetStore((s) => s.sessionInvitations);
  const addSessionInvitation = useFleetStore((s) => s.addSessionInvitation);

  const [nodeId, setNodeId] = useState(enrollModalState.prefillNodeId ?? '');
  const [targetAgentId, setTargetAgentId] = useState(
    enrollModalState.targetAgentId ?? ''
  );
  const [selectedInvitationId, setSelectedInvitationId] = useState<
    string | null
  >(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const createInvitation = useCreateFleetInvitationMutation();

  const effectiveNodeId = nodeId.trim();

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

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setValidationError(null);

    if (!effectiveNodeId) {
      setValidationError('Enter a target Node UUID before generating.');
      return;
    }

    const cleanTargetAgentId = targetAgentId.trim();
    const idempotencyKey = createFleetIdempotencyKey();

    createInvitation.mutate(
      {
        payload: {
          node_id: effectiveNodeId,
          ...(cleanTargetAgentId
            ? { target_agent_id: cleanTargetAgentId }
            : {}),
        },
        idempotencyKey,
      },
      {
        onSuccess: (response) => {
          const created = response.data;
          const invitationId = created.invitation_id ?? created.operation_id;
          addSessionInvitation({
            invitation_id: invitationId,
            operation_id: created.operation_id,
            ...(created.invitation_token
              ? { invitation_token: created.invitation_token }
              : {}),
            node_id: created.node_id ?? effectiveNodeId,
            ...(created.target_agent_id
              ? { target_agent_id: created.target_agent_id }
              : cleanTargetAgentId
                ? { target_agent_id: cleanTargetAgentId }
                : {}),
            status: created.status,
            ...(created.expires_at ? { expires_at: created.expires_at } : {}),
            created_at: new Date().toISOString(),
          });
          setSelectedInvitationId(invitationId);
        },
      }
    );
  }

  const mutationErrorMessage = createInvitation.isError
    ? isApiError(createInvitation.error)
      ? createInvitation.error.message
      : 'Failed to generate enrollment invitation.'
    : null;

  return (
    <ModalLayout
      title="Enroll Agent"
      maxWidth="max-w-4xl"
      isPending={createInvitation.isPending}
      onClose={onClose}
    >
      <div className="custom-scrollbar grid grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-2">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="manual-node-id"
              className="block text-xs font-semibold text-foreground"
            >
              Target Node UUID <span className="text-critical">*</span>
            </label>
            <input
              id="manual-node-id"
              type="text"
              value={nodeId}
              onChange={(event) => setNodeId(event.target.value)}
              placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
              className={`${INPUT_CLASS} font-mono`}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="target-agent-id"
              className="block text-xs font-semibold text-foreground"
            >
              Target Agent ID{' '}
              <span className="font-normal text-muted-foreground">
                (Optional — targeted re-enrollment)
              </span>
            </label>
            <input
              id="target-agent-id"
              type="text"
              value={targetAgentId}
              onChange={(event) => setTargetAgentId(event.target.value)}
              placeholder="Leave blank for ordinary enrollment"
              className={`${INPUT_CLASS} font-mono`}
            />
          </div>

          {validationError || mutationErrorMessage ? (
            <p
              role="alert"
              className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
            >
              {validationError ?? mutationErrorMessage}
            </p>
          ) : null}

          <div className="flex items-center justify-center gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={createInvitation.isPending}
              className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={createInvitation.isPending || !effectiveNodeId}
              className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {createInvitation.isPending
                ? 'Generating…'
                : 'Generate Enrollment Token'}
            </button>
          </div>
        </form>

        <EnrollTokenResult
          activeInvitation={activeInvitation}
          sessionInvitations={sessionInvitations}
          onSelectInvitation={setSelectedInvitationId}
        />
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
