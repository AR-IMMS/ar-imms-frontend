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
import type { AssetApiType, AssetApiUpdateRequest } from '@/types/assets';
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  ASSET_NAME_MAX_LENGTH,
  ASSET_PAGE_SIZE_MAX,
  ASSET_TYPES,
  ASSET_TYPE_LABEL,
  DEFAULT_ASSET_TYPE,
} from '../../lib/constant';
import { AssetModelSelect } from './asset-model-select';

const INPUT_CLASS =
  'w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60';
const LABEL_CLASS =
  'font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground';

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
      key="create-asset"
      mode="create"
      assetId={null}
      initialAssetType={DEFAULT_ASSET_TYPE}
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
        title="Edit asset"
        maxWidth="max-w-md"
      >
        <div className="space-y-3 p-6" aria-busy="true">
          <div className="h-10 animate-pulse rounded-lg bg-surface-2" />
          <div className="h-10 animate-pulse rounded-lg bg-surface-2" />
          {assetQuery.isError && (
            <p className="text-xs text-critical">Could not load this asset.</p>
          )}
        </div>
      </ModalLayout>
    );
  }

  return (
    <AssetForm
      mode="edit"
      assetId={ref.id}
      initialAssetType={ref.asset_type}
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
  initialAssetType,
  initialName,
  initialModel,
  initialSerial,
  isRetired,
}: {
  mode: 'create' | 'edit';
  assetId: string | null;
  initialAssetType: AssetApiType;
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

  const [assetType, setAssetType] = useState<AssetApiType>(initialAssetType);
  const [name, setName] = useState(initialName);
  const [modelId, setModelId] = useState(initialModel);
  const [serialNumber, setSerialNumber] = useState(initialSerial);

  const trimmedName = name.trim();
  const trimmedModel = modelId.trim();
  const trimmedSerial = serialNumber.trim();
  const typeLabel = ASSET_TYPE_LABEL[assetType];
  const error = !trimmedName
    ? 'Asset name is required.'
    : trimmedName.length > ASSET_NAME_MAX_LENGTH
      ? `Asset name must be ${ASSET_NAME_MAX_LENGTH} characters or fewer.`
      : trimmedModel.length > ASSET_NAME_MAX_LENGTH
        ? `Model ID must be ${ASSET_NAME_MAX_LENGTH} characters or fewer.`
        : trimmedSerial.length > ASSET_NAME_MAX_LENGTH
          ? `Serial number must be ${ASSET_NAME_MAX_LENGTH} characters or fewer.`
          : null;

  const handleClose = () => {
    if (!isPending) setAssetModalState(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (error || isPending || isRetired) return;

    if (mode === 'create') {
      registerAsset.mutate(
        {
          name: trimmedName,
          asset_type: assetType,
          ...(trimmedModel ? { model_id: trimmedModel } : {}),
          ...(trimmedSerial
            ? { manufacturer_serial_number: trimmedSerial }
            : {}),
        },
        {
          onSuccess: (res) => {
            toast.success(`${typeLabel} "${res.data.name}" registered.`);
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
          toast.success(`${typeLabel} "${res.data.name}" updated.`);
          setAssetModalState(null);
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={handleClose}
      title={
        mode === 'edit' ? `Edit ${initialName}` : 'Register physical asset'
      }
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        {isRetired && (
          <p className="rounded-lg border border-critical/30 bg-critical/10 p-3 text-xs text-critical">
            Retired assets cannot be edited.
          </p>
        )}

        {mode === 'create' ? (
          <div className="space-y-1.5">
            <label htmlFor="asset-type" className={LABEL_CLASS}>
              Asset type{' '}
              <span className="text-critical" aria-hidden="true">
                *
              </span>
            </label>
            <select
              id="asset-type"
              disabled={isPending}
              value={assetType}
              onChange={(e) => {
                setAssetType(e.target.value as AssetApiType);
                setModelId('');
              }}
              className={INPUT_CLASS}
            >
              {ASSET_TYPES.map((typeOption) => (
                <option key={typeOption} value={typeOption}>
                  {ASSET_TYPE_LABEL[typeOption]} ({typeOption})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-lg border border-border bg-surface-1 px-3 py-2 font-mono text-xs">
            <span className="uppercase text-muted-foreground">Asset type</span>
            <span className="rounded border border-entity-node/30 bg-entity-node/10 px-2 py-0.5 text-xs font-semibold text-entity-node">
              {assetType}
            </span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="asset-name" className={LABEL_CLASS}>
            Asset name{' '}
            <span className="text-critical" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="asset-name"
            type="text"
            required
            aria-required="true"
            autoComplete="off"
            spellCheck={false}
            autoFocus
            disabled={isPending || isRetired}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. srv-edge-01…"
            className={INPUT_CLASS}
          />
        </div>

        <AssetModelSelect
          assetType={assetType}
          value={modelId}
          onChange={setModelId}
          disabled={isPending || isRetired}
        />

        <div className="space-y-1.5">
          <label htmlFor="asset-serial" className={LABEL_CLASS}>
            Manufacturer serial number{' '}
            <span className="ml-1 font-normal lowercase text-muted-foreground">
              (optional)
            </span>
          </label>
          <input
            id="asset-serial"
            type="text"
            autoComplete="off"
            spellCheck={false}
            disabled={isPending || isRetired}
            value={serialNumber}
            onChange={(e) => setSerialNumber(e.target.value)}
            placeholder="e.g. SN-2026-0001…"
            className={INPUT_CLASS}
          />
        </div>

        {name.length > 0 && error && (
          <p className="text-xs text-critical">{error}</p>
        )}

        <div className="flex items-center justify-center gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={handleClose}
            className="min-h-9 cursor-pointer rounded-lg border border-border px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending || !!error || isRetired}
            className="min-h-9 cursor-pointer rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            {isPending
              ? 'Saving…'
              : mode === 'edit'
                ? 'Save Changes'
                : `Register ${typeLabel}`}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
