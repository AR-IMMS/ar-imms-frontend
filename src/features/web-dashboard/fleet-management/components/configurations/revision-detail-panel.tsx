'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import {
  Copy,
  FileCode2,
  GitCompareArrows,
  Layers,
  Rocket,
  ShieldCheck,
  X,
} from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import { useFleetRevisionQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { useFleetStore } from '../../hooks/useFleetStore';
import { parseRawYamlToComposerGraph } from '../../lib/fleet-composer-yaml-import';
import { FLEET_ROUTES } from '../../lib/fleet-ui-constants';
import { injectYamlHeaderComment } from '../../lib/fleet-yaml-metadata';
import { NewDeploymentWizardModal } from '../deployments/new-deployment-wizard-modal';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { RevisionCompareModal } from './revision-compare-modal';
import { RevisionCompatibilityModal } from './revision-compatibility-modal';
import { RevisionOverviewTab } from './revision-overview-tab';
import { RevisionYamlTab } from './revision-yaml-tab';

const SECONDARY_BTN =
  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

type RevisionTab = 'overview' | 'yaml';

const TABS: ReadonlyArray<{ id: RevisionTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'yaml', label: 'YAML' },
];

interface RevisionDetailPanelProps {
  revisionId: string;
  onClose: () => void;
}

export function RevisionDetailPanel({
  revisionId,
  onClose,
}: RevisionDetailPanelProps) {
  const router = useRouter();
  const headingId = useId();
  const [activeTab, setActiveTab] = useState<RevisionTab>('overview');
  const [deployOpen, setDeployOpen] = useState(false);
  const [compatOpen, setCompatOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [composerCloneError, setComposerCloneError] = useState<string | null>(
    null
  );

  const { canWriteFleetConfig, canExecuteRollout } = useFleetPermissions();
  const setSelectedDeploymentId = useFleetStore(
    (s) => s.setSelectedDeploymentId
  );
  const openRawYamlModal = useFleetStore((s) => s.openRawYamlModal);
  const openComposerModal = useFleetStore((s) => s.openComposerModal);
  const rawYamlOpen = useFleetStore((s) => s.rawYamlModalState.isOpen);
  const composerOpen = useFleetStore((s) => s.composerModalState.isOpen);

  const revisionQuery = useFleetRevisionQuery(revisionId);
  const revision = revisionQuery.data?.data;
  const hasOpenModal =
    deployOpen || compatOpen || compareOpen || rawYamlOpen || composerOpen;

  useEffect(() => {
    if (hasOpenModal) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [hasOpenModal, onClose]);

  function handleCloneToComposer() {
    if (!revision) {
      return;
    }
    setComposerCloneError(null);
    const parsed = parseRawYamlToComposerGraph(revision.raw_yaml);
    if (!parsed.ok) {
      setComposerCloneError(parsed.error);
      return;
    }
    openComposerModal({
      initialGraph: parsed.data.graph,
      initialPreservedBlocks: parsed.data.preservedRawBlocks,
      ...(revision.description
        ? { initialDescription: revision.description }
        : {}),
      sourceNote: `Cloned from revision ${revision.revision_id.slice(0, 8)}. Validate (Dry Run) before saving a new immutable revision.`,
      omittedWarnings: parsed.data.omittedWarnings,
    });
  }

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/45 light:bg-slate-900/25"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="fixed inset-y-0 right-0 z-40 flex w-full flex-col border-l border-border bg-background shadow-xl md:w-[45vw] md:min-w-[460px] md:max-w-[780px]"
      >
        <header className="shrink-0 space-y-3 border-b border-border bg-surface-1 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-xs font-semibold uppercase text-primary">
                  <FileCode2 className="size-3" aria-hidden="true" />
                  Revision
                </span>
              </div>
              <h2
                id={headingId}
                className="truncate font-mono text-base font-semibold text-foreground"
              >
                Revision {revisionId.slice(0, 8)}
              </h2>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">ID</span>
                <CopyableUserId value={revisionId} />
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close revision detail panel"
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>

          {revision ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {canExecuteRollout ? (
                  <button
                    type="button"
                    onClick={() => setDeployOpen(true)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Rocket className="size-3.5" aria-hidden="true" />
                    <span>Bulk Deploy</span>
                  </button>
                ) : null}

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCompatOpen(true)}
                    className={SECONDARY_BTN}
                  >
                    <ShieldCheck
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <span>Check Compatibility</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareOpen(true)}
                    className={SECONDARY_BTN}
                  >
                    <GitCompareArrows className="size-3.5" aria-hidden="true" />
                    <span>Compare</span>
                  </button>

                  {canWriteFleetConfig ? (
                    <>
                      <button
                        type="button"
                        onClick={handleCloneToComposer}
                        className={SECONDARY_BTN}
                      >
                        <Layers className="size-3.5" aria-hidden="true" />
                        <span>Clone to Visual Composer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openRawYamlModal({
                            initialYaml: injectYamlHeaderComment(
                              revision.raw_yaml,
                              {
                                mode: 'clone',
                                revisionId: revision.revision_id,
                                sha256: revision.sha256,
                                source: revision.source,
                              }
                            ),
                            ...(revision.description
                              ? { initialDescription: revision.description }
                              : {}),
                            sourceNote: `Cloned from revision ${revision.revision_id.slice(0, 8)}. Saving creates a new immutable revision.`,
                          })
                        }
                        className={SECONDARY_BTN}
                      >
                        <Copy className="size-3.5" aria-hidden="true" />
                        <span>Clone to YAML</span>
                      </button>
                    </>
                  ) : null}
                </div>
              </div>

              {composerCloneError ? (
                <p
                  role="alert"
                  className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
                >
                  {composerCloneError}
                </p>
              ) : null}
            </div>
          ) : null}
        </header>

        <div
          role="tablist"
          aria-label="Revision detail sections"
          className="flex shrink-0 border-b border-border bg-surface-1 px-5"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer border-b-2 px-3 py-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-5">
          {revisionQuery.isError ? (
            <FleetErrorState
              error={revisionQuery.error}
              onRetry={() => void revisionQuery.refetch()}
              isRetrying={revisionQuery.isFetching}
            />
          ) : !revision ? (
            <FleetTableSkeleton rows={5} />
          ) : activeTab === 'overview' ? (
            <RevisionOverviewTab revision={revision} />
          ) : (
            <RevisionYamlTab revision={revision} />
          )}
        </div>
      </aside>

      {deployOpen && revision ? (
        <NewDeploymentWizardModal
          initialStep={2}
          initialRevisionId={revision.revision_id}
          onClose={() => setDeployOpen(false)}
          onCreated={(summary) => {
            setDeployOpen(false);
            onClose();
            setSelectedDeploymentId(summary.deployment_id);
            router.push(FLEET_ROUTES.deployments);
          }}
        />
      ) : null}

      {compatOpen && revision ? (
        <RevisionCompatibilityModal
          revision={revision}
          onClose={() => setCompatOpen(false)}
        />
      ) : null}

      {compareOpen && revision ? (
        <RevisionCompareModal
          initialTargetId={revision.revision_id}
          onClose={() => setCompareOpen(false)}
        />
      ) : null}
    </>
  );
}
