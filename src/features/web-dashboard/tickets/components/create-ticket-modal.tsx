'use client';
import TicketEditor, { type TicketCreateDraftSeed } from './ticket-editor';
export default function CreateTicketModal({
  initialDraft,
  onClose,
  onCreated,
}: {
  initialDraft?: TicketCreateDraftSeed;
  onClose: () => void;
  onCreated: (_id: number) => void;
}) {
  return (
    <TicketEditor
      action="create"
      initialDraft={initialDraft}
      onClose={onClose}
      onCreated={onCreated}
    />
  );
}
