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
  'w-full bg-background border border-[#25304A] text-foreground rounded-lg p-2.5 font-mono text-xs focus:outline-none focus:border-cyan disabled:opacity-60';
const LABEL_CLASS =
  'font-mono text-xs text-muted-foreground/80 light:text-muted-foreground light:font-bold uppercase';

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
          <div className="h-4 w-24 rounded bg-white/5 light:bg-black/5 animate-pulse" />
          <div className="h-10 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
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
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="space-y-1">
          <label className={LABEL_CLASS}>Data center</label>
          <div className="w-full rounded-lg border border-[#25304A]/60 bg-background/40 p-2.5 font-mono text-xs text-muted-foreground">
            {dataCenter?.name ?? 'Loading...'}
          </div>
          <p className="text-[10px] text-muted-foreground/70">
            A site cannot be moved to another data center after creation.
          </p>
        </div>

        <div className="space-y-1">
          <label htmlFor="site-name" className={LABEL_CLASS}>
            Site name
          </label>
          <input
            id="site-name"
            type="text"
            autoFocus
            value={name}
            disabled={isPending}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!nameError}
            className={INPUT_CLASS}
            placeholder="e.g. Hanoi Campus"
          />
          {name.length > 0 && nameError && (
            <p className="text-[11px] text-critical">{nameError}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#25304A] pt-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="px-4 py-2 text-xs font-mono rounded-lg border border-border/30 text-muted-foreground hover:text-foreground hover:bg-white/5 transition disabled:opacity-40"
          >
            CANCEL
          </button>
          <button
            type="submit"
            disabled={
              isPending || !!nameError || (mode === 'create' && !dataCenter)
            }
            className="px-4 py-2 text-xs font-mono rounded-lg bg-cyan text-primary-foreground font-semibold hover:brightness-110 transition disabled:opacity-40"
          >
            {isPending
              ? 'SAVING...'
              : mode === 'edit'
                ? 'SAVE CHANGES'
                : 'CREATE SITE'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
