'use client';

import { AlertTriangle, Loader2 } from 'lucide-react';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { FLEET_ERROR_CODES } from '../../lib/fleet-constants';
import { extractTemplateBundleConflictInfo } from '../../lib/fleet-stack-builder-utils';

interface ComposerStackBuilderFooterProps {
  selectedCount: number;
  hasDraft: boolean;
  inheritLive: boolean;
  isPending: boolean;
  error: unknown;
  onInheritLiveChange: (_checked: boolean) => void;
  onCancel: () => void;
  onBuild: () => void;
}

export function ComposerStackBuilderFooter({
  selectedCount,
  hasDraft,
  inheritLive,
  isPending,
  error,
  onInheritLiveChange,
  onCancel,
  onBuild,
}: ComposerStackBuilderFooterProps) {
  const isConflictError =
    isApiError(error) &&
    (error.code === FLEET_ERROR_CODES.TEMPLATE_BUNDLE_CONFLICT ||
      error.status === 400);

  return (
    <>
      {error ? (
        <div
          role="alert"
          className="mx-4 mb-3 space-y-1 rounded-md border border-critical/40 bg-critical/10 p-3 text-xs text-critical"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>
              {isConflictError
                ? 'Template bundle conflict'
                : 'Instantiation failed'}
            </span>
          </div>
          {isConflictError && isApiError(error) ? (
            <>
              <p className="text-foreground">
                {extractTemplateBundleConflictInfo(error.message).reason}
              </p>
              <p className="text-muted-foreground">
                {extractTemplateBundleConflictInfo(error.message).guidance}
              </p>
            </>
          ) : (
            <p className="text-foreground">
              {isApiError(error)
                ? error.message
                : 'Unable to instantiate selected templates.'}
            </p>
          )}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-2/40 px-4 py-3 text-xs">
        <label className="flex cursor-pointer items-center gap-2 text-foreground">
          <input
            type="checkbox"
            checked={inheritLive}
            onChange={(event) => onInheritLiveChange(event.target.checked)}
            className="size-4 cursor-pointer accent-primary"
          />
          <span>Inherit live config (merge)</span>
        </label>

        <div className="flex items-center gap-2">
          {hasDraft && !inheritLive ? (
            <span className="font-mono text-xs text-amber">
              Replaces current draft
            </span>
          ) : null}
          <button
            type="button"
            onClick={onCancel}
            className="h-8 cursor-pointer rounded-md border border-border bg-background px-3 font-medium text-foreground hover:bg-surface-2"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={selectedCount === 0 || isPending}
            onClick={onBuild}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            <span>
              {selectedCount > 1
                ? `Instantiate Bundle (${selectedCount})`
                : hasDraft && !inheritLive
                  ? 'Replace & Load'
                  : 'Instantiate Template'}
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
