'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import { useCreateRackInRoomMutation } from '@/hooks/asset/use-asset-mutations';
import {
  useDefaultDataCenterQuery,
  useRoomsQuery,
  useSitesQuery,
} from '@/hooks/asset/use-asset-topology-queries';
import type { RoomMapCell } from '@/types/asset-topology';
import type { RackRotation } from '@/types/assets';
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  resolveRoomEtag,
  useRoomMapWithEtag,
} from '../../hooks/useRoomMapWithEtag';
import {
  ASSET_NAME_MAX_LENGTH,
  RACK_DEFAULT_U_CAPACITY,
  RACK_ROTATIONS,
  RACK_U_CAPACITY_PRESETS,
} from '../../lib/constant';
import { handleRoomLayoutConflict } from '../../lib/utils/etag';
import { formatCellLabel } from '../../lib/utils/room-grid';
import { RoomCellPicker } from './room-cell-picker';

const INPUT_CLASS =
  'h-9 w-full rounded-md border border-border bg-surface-1 px-3 text-xs text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60';
const LABEL_CLASS = 'block text-xs font-medium text-foreground';

interface CreateRackFormProps {
  initialSiteId: string;
  initialRoomId: string;
  initialCell: RoomMapCell | null;
}

export function CreateRackForm({
  initialSiteId,
  initialRoomId,
  initialCell,
}: CreateRackFormProps) {
  const setCreateEditRackModal = useAssetStore((s) => s.setCreateEditRackModal);
  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);

  const dcQuery = useDefaultDataCenterQuery();
  const sitesQuery = useSitesQuery(
    dcQuery.data?.data.id ?? '',
    undefined,
    !!dcQuery.data?.data.id
  );
  const sites = sitesQuery.data?.data ?? [];

  const [siteId, setSiteId] = useState(initialSiteId);
  const effectiveSiteId = siteId || sites[0]?.id || '';

  const roomsQuery = useRoomsQuery(
    effectiveSiteId,
    undefined,
    !!effectiveSiteId
  );
  const rooms = roomsQuery.data?.data ?? [];

  const [roomId, setRoomId] = useState(initialRoomId);
  const effectiveRoomId = roomId || rooms[0]?.id || '';

  const { roomMap, isLoading: isMapLoading } = useRoomMapWithEtag(
    effectiveRoomId,
    !!effectiveRoomId
  );

  const [name, setName] = useState('');
  const [uCapacity, setUCapacity] = useState(String(RACK_DEFAULT_U_CAPACITY));
  const [selectedCell, setSelectedCell] = useState<RoomMapCell | null>(
    initialCell
  );
  const [rotation, setRotation] = useState<RackRotation>(RACK_ROTATIONS[0]);
  const [isResolving, setIsResolving] = useState(false);

  const createRack = useCreateRackInRoomMutation();
  const isPending = createRack.isPending || isResolving;

  const trimmedName = name.trim();
  const parsedCapacity = Number(uCapacity);
  const validCapacity =
    uCapacity.trim() !== '' &&
    Number.isInteger(parsedCapacity) &&
    parsedCapacity >= 1;

  let error: string | null = null;
  if (!effectiveRoomId) error = 'Select an active room.';
  else if (!trimmedName) error = 'Rack name is required.';
  else if (trimmedName.length > ASSET_NAME_MAX_LENGTH)
    error = `Rack name must be ${ASSET_NAME_MAX_LENGTH} characters or fewer.`;
  else if (!validCapacity) error = 'U capacity must be a whole number >= 1.';
  else if (!selectedCell) error = 'Pick an available floor cell on the grid.';

  const handleClose = () => {
    if (isPending) return;
    setCreateEditRackModal(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (error || isPending || !selectedCell || !effectiveRoomId) return;

    setIsResolving(true);
    let etag: string;
    try {
      etag = await resolveRoomEtag(effectiveRoomId);
    } catch {
      toast.error('Could not resolve room layout ETag.');
      setIsResolving(false);
      return;
    }
    setIsResolving(false);

    createRack.mutate(
      {
        roomId: effectiveRoomId,
        etag,
        payload: {
          name: trimmedName,
          column: selectedCell.column,
          row: selectedCell.row,
          rotation,
          u_capacity: parsedCapacity,
        },
      },
      {
        onSuccess: (res) => {
          toast.success(`Rack "${res.data.name}" created.`);
          setSelectedRoomId(effectiveRoomId, effectiveSiteId);
          setSelectedRackId(res.data.id);
          setActivePanelType('rack');
          setCreateEditRackModal(null);
        },
        onError: (err) => {
          if (handleRoomLayoutConflict(err, [effectiveRoomId])) {
            setSelectedCell(null);
          }
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow="ADMIN // REGISTER RACK"
      title="Create and place rack"
      isPending={isPending}
      maxWidth="max-w-xl"
    >
      <form
        onSubmit={handleSubmit}
        className="flex-1 space-y-4 overflow-y-auto p-6 custom-scrollbar"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="rack-site" className={LABEL_CLASS}>
              Site
            </label>
            <select
              id="rack-site"
              value={effectiveSiteId}
              disabled={isPending || sitesQuery.isLoading}
              onChange={(e) => {
                setSiteId(e.target.value);
                setRoomId('');
                setSelectedCell(null);
              }}
              className={INPUT_CLASS}
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rack-room" className={LABEL_CLASS}>
              Room
            </label>
            <select
              id="rack-room"
              value={effectiveRoomId}
              disabled={isPending || roomsQuery.isLoading || rooms.length === 0}
              onChange={(e) => {
                setRoomId(e.target.value);
                setSelectedCell(null);
              }}
              className={INPUT_CLASS}
            >
              {rooms.length === 0 && <option value="">No active rooms</option>}
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="rack-name" className={LABEL_CLASS}>
              Rack name
            </label>
            <input
              id="rack-name"
              name="rackName"
              type="text"
              autoFocus
              autoComplete="off"
              spellCheck={false}
              disabled={isPending}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rack-A01…"
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rack-capacity" className={LABEL_CLASS}>
              Capacity (U)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="rack-capacity"
                name="rackCapacity"
                type="number"
                inputMode="numeric"
                min={1}
                disabled={isPending}
                value={uCapacity}
                onChange={(e) => setUCapacity(e.target.value)}
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
              {RACK_U_CAPACITY_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={isPending}
                  onClick={() => setUCapacity(String(preset))}
                  className={`h-9 shrink-0 cursor-pointer rounded-md border px-2.5 font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                    parsedCapacity === preset
                      ? 'border-primary bg-primary/10 font-semibold text-primary'
                      : 'border-border bg-surface-1 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  {preset}U
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className={LABEL_CLASS}>Floor cell</span>
            <span className="text-xs tabular-nums text-primary">
              {selectedCell
                ? formatCellLabel(selectedCell.column, selectedCell.row)
                : 'None selected'}
            </span>
          </div>
          <RoomCellPicker
            roomMap={roomMap}
            isLoading={isMapLoading}
            selectedCell={selectedCell}
            onSelectCell={setSelectedCell}
          />
        </div>

        <div className="space-y-1.5">
          <span className={LABEL_CLASS}>Orientation</span>
          <div className="grid grid-cols-4 gap-2">
            {RACK_ROTATIONS.map((deg) => (
              <button
                key={deg}
                type="button"
                disabled={isPending}
                onClick={() => setRotation(deg)}
                className={`h-9 cursor-pointer rounded-md border font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                  rotation === deg
                    ? 'border-primary bg-primary/10 font-semibold text-primary'
                    : 'border-border bg-surface-1 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                }`}
              >
                {deg}°
              </button>
            ))}
          </div>
        </div>

        {error && name.length > 0 && (
          <p className="text-xs text-critical" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center justify-center gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={handleClose}
            className="h-9 cursor-pointer rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending || !!error}
            className="h-9 cursor-pointer rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            {isPending ? 'Creating…' : 'Create rack'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
