'use client';

import { RefreshCw } from 'lucide-react';
import { useAssetModelListQuery } from '@/hooks/asset/use-asset-queries';
import type { AssetApiType } from '@/types/assets';

const LABEL_CLASS =
  'font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground';
const SELECT_CLASS =
  'w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60';

interface AssetModelSelectProps {
  assetType: AssetApiType;
  value: string;
  onChange: (_value: string) => void;
  disabled: boolean;
}

export function AssetModelSelect({
  assetType,
  value,
  onChange,
  disabled,
}: AssetModelSelectProps) {
  const { data, isLoading, isError, refetch } = useAssetModelListQuery({
    asset_type: assetType,
  });

  const models = data?.data ?? [];
  const hasUnlistedCurrentValue =
    Boolean(value) && !models.some((model) => model.id === value);
  const isSelectDisabled =
    disabled || isLoading || (!isError && models.length === 0 && !value);

  return (
    <div className="space-y-1.5">
      <label htmlFor="asset-model" className={LABEL_CLASS}>
        Asset model{' '}
        <span className="ml-1 font-normal lowercase text-muted-foreground">
          (optional)
        </span>
      </label>
      <select
        id="asset-model"
        disabled={isSelectDisabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={SELECT_CLASS}
      >
        {isLoading ? (
          <option value="">Loading asset models…</option>
        ) : (
          <>
            <option value="">None (unassigned)</option>
            {hasUnlistedCurrentValue && (
              <option value={value}>{value} (current)</option>
            )}
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} ({model.id})
              </option>
            ))}
          </>
        )}
      </select>

      {!isLoading && !isError && models.length === 0 && (
        <p className="font-mono text-xs leading-relaxed text-muted-foreground">
          No {assetType} models provisioned in catalog yet (optional).
        </p>
      )}

      {isError && (
        <div className="flex items-center justify-between gap-2 font-mono text-xs text-critical">
          <span>Could not load asset model catalog.</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RefreshCw className="size-3" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}
    </div>
  );
}
