'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useRegisterAssetMutation,
  useUpdateAssetMutation,
} from '@/hooks/asset/use-asset-mutations';
import {
  useAssetListQuery,
  useAssetQuery,
} from '@/hooks/asset/use-asset-queries';
import type { AssetApiUpdateRequest } from '@/types/assets';
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  ASSET_NAME_MAX_LENGTH,
  ASSET_PAGE_SIZE_MAX,
  DEFAULT_ASSET_TYPE,
} from '../../lib/constant';

const INPUT_CLASS =
  'w-full bg-background border border-[#25304A] text-foreground rounded-lg p-2.5 font-mono text-xs focus:outline-none focus:border-cyan disabled:opacity-60';
const LABEL_CLASS =
  'font-mono text-xs text-muted-foreground/80 light:text-muted-foreground light:font-bold uppercase';

export default function AssetFormModal() {
  const modal = useAssetStore((s) => s.assetModalState);
  if (!modal?.isOpen) return null;

  if (modal.mode === 'edit' && modal.assetId) {
    return (
      <EditAssetLoader key={`edit-${modal.assetId}`} assetId={modal.assetId} />
    );
  }

  return (
    <AssetForm
      key="create-node"
      mode="create"
      assetId={null}
      initialName=""
      initialModel=""
      initialSerial=""
      isRetired={false}
    />
  );
}

function EditAssetLoader({ assetId }: { assetId: string }) {
  const setAssetModalState = useAssetStore((s) => s.setAssetModalState);
  const assetQuery = useAssetQuery(assetId);
  const listQuery = useAssetListQuery({ page_size: ASSET_PAGE_SIZE_MAX });

  const ref = assetQuery.data?.data;
  const full = listQuery.data?.data.find((item) => item.id === assetId);

  if (!ref || listQuery.isLoading) {
    return (
      <ModalLayout
        onClose={() => setAssetModalState(null)}
        eyebrow="ADMIN // EDIT NODE"
        title="Edit node"
        maxWidth="max-w-md"
      >
        <div className="p-6 space-y-3" aria-busy="true">
          <div className="h-10 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
          <div className="h-10 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
          {assetQuery.isError && (
            <p className="text-xs text-critical">Could not load this node.</p>
          )}
        </div>
      </ModalLayout>
    );
  }

  return (
    <AssetForm
      mode="edit"
      assetId={ref.id}
      initialName={ref.name}
      initialModel={full?.model_id ?? ''}
      initialSerial={full?.manufacturer_serial_number ?? ''}
      isRetired={ref.lifecycle_state === 'RETIRED'}
    />
  );
}

function AssetForm({
  mode,
  assetId,
  initialName,
  initialModel,
  initialSerial,
  isRetired,
}: {
  mode: 'create' | 'edit';
  assetId: string | null;
  initialName: string;
  initialModel: string;
  initialSerial: string;
  isRetired: boolean;
}) {
  const setAssetModalState = useAssetStore((s) => s.setAssetModalState);
  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setSelectedAssetId = useAssetStore((s) => s.setSelectedAssetId);
  const setSelectedNodeCode = useAssetStore((s) => s.setSelectedNodeCode);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );
  const setActiveDrawerSection = useAssetStore((s) => s.setActiveDrawerSection);

  const registerAsset = useRegisterAssetMutation();
  const updateAsset = useUpdateAssetMutation();
  const isPending = registerAsset.isPending || updateAsset.isPending;

  const [name, setName] = useState(initialName);
  const [modelId, setModelId] = useState(initialModel);
  const [serialNumber, setSerialNumber] = useState(initialSerial);

  const trimmedName = name.trim();
  const trimmedModel = modelId.trim();
  const trimmedSerial = serialNumber.trim();

  let error: string | null = null;
  if (!trimmedName) error = 'Node name is required.';
  else if (trimmedName.length > ASSET_NAME_MAX_LENGTH)
    error = `Node name must be ${ASSET_NAME_MAX_LENGTH} characters or fewer.`;
  else if (trimmedModel.length > ASSET_NAME_MAX_LENGTH)
    error = `Model ID must be ${ASSET_NAME_MAX_LENGTH} characters or fewer.`;
  else if (trimmedSerial.length > ASSET_NAME_MAX_LENGTH)
    error = `Serial number must be ${ASSET_NAME_MAX_LENGTH} characters or fewer.`;

  const handleClose = () => {
    if (isPending) return;
    setAssetModalState(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (error || isPending || isRetired) return;

    if (mode === 'create') {
      registerAsset.mutate(
        {
          name: trimmedName,
          asset_type: DEFAULT_ASSET_TYPE,
          ...(trimmedModel ? { model_id: trimmedModel } : {}),
          ...(trimmedSerial
            ? { manufacturer_serial_number: trimmedSerial }
            : {}),
        },
        {
          onSuccess: (res) => {
            toast.success(`Node "${res.data.name}" registered.`);
            setSelectedRackId(null);
            setSelectedAssetId(res.data.id);
            setSelectedNodeCode(res.data.id);
            setActivePanelType('node');
            setActiveDrawerSection('unmapped');
            setIsUnmappedDrawerOpen(true);
            setAssetModalState(null);
          },
        }
      );
      return;
    }

    if (!assetId) return;

    const payload: AssetApiUpdateRequest = {};
    if (trimmedName !== initialName) payload.name = trimmedName;
    if (trimmedModel !== initialModel) {
      payload.model_id = trimmedModel ? trimmedModel : null;
    }
    if (trimmedSerial !== initialSerial) {
      payload.manufacturer_serial_number = trimmedSerial ? trimmedSerial : null;
    }

    if (Object.keys(payload).length === 0) {
      setAssetModalState(null);
      return;
    }

    updateAsset.mutate(
      { assetId, payload },
      {
        onSuccess: (res) => {
          toast.success(`Node "${res.data.name}" updated.`);
          setAssetModalState(null);
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow={
        mode === 'edit' ? 'ADMIN // EDIT NODE' : 'ADMIN // REGISTER NODE'
      }
      title={mode === 'edit' ? `Edit ${initialName}` : 'Register physical node'}
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {isRetired && (
          <p className="rounded-lg border border-critical/30 bg-critical/5 p-3 text-xs text-critical">
            Retired nodes cannot be edited.
          </p>
        )}

        <div className="flex items-center justify-between rounded-lg border border-border/50 bg-background/40 px-3 py-2 font-mono text-xs">
          <span className="text-muted-foreground uppercase">Asset type</span>
          <span className="rounded border border-cyan/30 bg-cyan/10 px-2 py-0.5 text-[10px] font-bold text-cyan-ice">
            {DEFAULT_ASSET_TYPE}
          </span>
        </div>

        <div className="space-y-1">
          <label htmlFor="asset-name" className={LABEL_CLASS}>
            Node name{' '}
            <span className="text-critical" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="asset-name"
            type="text"
            required
            aria-required="true"
            autoFocus
            disabled={isPending || isRetired}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. srv-edge-01"
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="asset-model" className={LABEL_CLASS}>
            Model ID{' '}
            <span className="ml-1 text-[10px] font-normal lowercase text-muted-foreground/60">
              (optional)
            </span>
          </label>
          <input
            id="asset-model"
            type="text"
            disabled={isPending || isRetired}
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            placeholder="e.g. Dell-R750"
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="asset-serial" className={LABEL_CLASS}>
            Manufacturer serial number{' '}
            <span className="ml-1 text-[10px] font-normal lowercase text-muted-foreground/60">
              (optional)
            </span>
          </label>
          <input
            id="asset-serial"
            type="text"
            disabled={isPending || isRetired}
            value={serialNumber}
            onChange={(e) => setSerialNumber(e.target.value)}
            placeholder="e.g. SN-2026-0001"
            className={INPUT_CLASS}
          />
        </div>

        {name.length > 0 && error && (
          <p className="text-[11px] text-critical">{error}</p>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-[#25304A] pt-4">
          <span className="font-mono text-[10px] text-muted-foreground/75">
            <span className="text-critical">*</span> Required field
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={isPending}
              onClick={handleClose}
              className="px-4 py-2 text-xs font-mono rounded-lg border border-border/30 text-muted-foreground hover:text-foreground hover:bg-white/5 transition disabled:opacity-40"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={isPending || !!error || isRetired}
              className="px-4 py-2 text-xs font-mono rounded-lg bg-cyan text-primary-foreground font-semibold hover:brightness-110 transition disabled:opacity-40"
            >
              {isPending
                ? 'SAVING...'
                : mode === 'edit'
                  ? 'SAVE CHANGES'
                  : 'REGISTER NODE'}
            </button>
          </div>
        </div>
      </form>
    </ModalLayout>
  );
}
