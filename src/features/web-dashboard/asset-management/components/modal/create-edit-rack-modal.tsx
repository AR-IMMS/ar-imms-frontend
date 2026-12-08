'use client';

import { useAssetStore } from '../../hooks/useAssetStore';
import { CreateRackForm } from './create-rack-form';
import { EditRackLoader } from './edit-rack-form';

export default function CreateEditRackModal() {
  const modal = useAssetStore((s) => s.createEditRackModal);
  const selectedSiteId = useAssetStore((s) => s.selectedSiteId);
  const selectedRoomId = useAssetStore((s) => s.selectedRoomId);

  if (!modal?.isOpen) return null;

  if (modal.rackId) {
    return (
      <EditRackLoader key={`edit-${modal.rackId}`} rackId={modal.rackId} />
    );
  }

  return (
    <CreateRackForm
      key={`create-${modal.roomId ?? selectedRoomId ?? 'none'}`}
      initialSiteId={selectedSiteId ?? ''}
      initialRoomId={modal.roomId ?? selectedRoomId ?? ''}
      initialCell={modal.defaultCoords ?? null}
    />
  );
}
