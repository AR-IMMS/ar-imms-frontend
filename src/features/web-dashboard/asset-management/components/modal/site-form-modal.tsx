'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useCreateSiteMutation,
  useUpdateSiteMutation,
} from '@/hooks/asset/use-asset-topology-mutations';
import {
  useDefaultDataCenterQuery,
  useSiteQuery,
} from '@/hooks/asset/use-asset-topology-queries';
import { useAssetStore } from '../../hooks/useAssetStore';

const INPUT_CLASS =
  'h-9 w-full rounded-md border border-border bg-surface-1 px-3 text-xs text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60';
const LABEL_CLASS = 'block text-xs font-medium text-foreground';

export default function SiteFormModal() {
  const siteModalState = useAssetStore((s) => s.siteModalState);
  if (!siteModalState?.isOpen) return null;

  return (
    <SiteFormLoader
      key={`${siteModalState.mode}-${siteModalState.siteId ?? 'new'}`}
      mode={siteModalState.mode}
      siteId={siteModalState.siteId ?? null}
    />
  );
}

function SiteFormLoader({
  mode,
  siteId,
}: {
  mode: 'create' | 'edit';
  siteId: string | null;
}) {
  const setSiteModalState = useAssetStore((s) => s.setSiteModalState);
  const siteQuery = useSiteQuery(siteId ?? '', mode === 'edit');
  const site = siteQuery.data?.data;

  if (mode === 'edit' && !site) {
    return (
      <ModalLayout
        onClose={() => setSiteModalState(null)}
        eyebrow="ADMIN // EDIT SITE"
        title="Edit site"
        maxWidth="max-w-md"
      >
        <div className="p-6 space-y-3" aria-busy="true">
          <div className="h-4 w-24 rounded bg-surface-2 animate-pulse" />
          <div className="h-9 rounded-md bg-surface-2 animate-pulse" />
          {siteQuery.isError && (
            <p className="text-xs text-critical">
              Could not load this site. Close and try again.
            </p>
          )}
        </div>
      </ModalLayout>
    );
  }

  return (
    <SiteForm mode={mode} siteId={siteId} initialName={site?.name ?? ''} />
  );
}

function SiteForm({
  mode,
  siteId,
  initialName,
}: {
  mode: 'create' | 'edit';
  siteId: string | null;
  initialName: string;
}) {
  const setSiteModalState = useAssetStore((s) => s.setSiteModalState);
  const setSelectedSiteId = useAssetStore((s) => s.setSelectedSiteId);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );

  const dataCenterQuery = useDefaultDataCenterQuery();
  const dataCenter = dataCenterQuery.data?.data;

  const createSite = useCreateSiteMutation();
  const updateSite = useUpdateSiteMutation();
  const isPending = createSite.isPending || updateSite.isPending;

  const [name, setName] = useState(initialName);
  const trimmed = name.trim();
  const nameError =
    trimmed.length === 0
      ? 'Site name is required.'
      : trimmed.length > 128
        ? 'Site name must be 128 characters or fewer.'
        : null;

  const handleClose = () => {
    if (isPending) return;
    setSiteModalState(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameError || isPending) return;

    if (mode === 'create') {
      if (!dataCenter) return;
      createSite.mutate(
        { dataCenterId: dataCenter.id, payload: { name: trimmed } },
        {
          onSuccess: (res) => {
            toast.success(`Site "${res.data.name}" created.`);
            setSelectedSiteId(res.data.id);
            setIsUnmappedDrawerOpen(false);
            setSiteModalState(null);
          },
        }
      );
      return;
    }

    if (!siteId) return;
    if (trimmed === initialName) {
      setSiteModalState(null);
      return;
    }
    updateSite.mutate(
      { siteId, payload: { name: trimmed } },
      {
        onSuccess: (res) => {
          toast.success(`Site renamed to "${res.data.name}".`);
          setSiteModalState(null);
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow={mode === 'edit' ? 'ADMIN // EDIT SITE' : 'ADMIN // NEW SITE'}
      title={mode === 'edit' ? 'Edit site' : 'Create site'}
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div className="space-y-1.5">
          <span className={LABEL_CLASS}>Data center</span>
          <div className="flex h-9 w-full items-center rounded-md border border-border bg-surface-2/60 px-3 text-xs text-muted-foreground">
            {dataCenter?.name ?? 'Loading…'}
          </div>
          <p className="text-xs text-muted-foreground">
            A site cannot be moved to another data center after creation.
          </p>
        </div>

        <div className="space-y-1.5 pb-3">
          <label htmlFor="site-name" className={LABEL_CLASS}>
            Site name
          </label>
          <input
            id="site-name"
            name="siteName"
            type="text"
            autoFocus
            autoComplete="off"
            value={name}
            disabled={isPending}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!nameError}
            className={INPUT_CLASS}
            placeholder="e.g. Hanoi Campus…"
          />
          {name.length > 0 && nameError && (
            <p className="text-xs text-critical" role="alert">
              {nameError}
            </p>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="h-9 cursor-pointer rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              isPending || !!nameError || (mode === 'create' && !dataCenter)
            }
            className="h-9 cursor-pointer rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            {isPending
              ? 'Saving…'
              : mode === 'edit'
                ? 'Save changes'
                : 'Create site'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
