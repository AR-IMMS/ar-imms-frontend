'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileCode2, GitCompareArrows, Layers } from 'lucide-react';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import type { FleetConfigurationSummary } from '@/types/fleet-config';
import { useFleetStore } from '../../hooks/useFleetStore';
import { FLEET_ROUTES } from '../../lib/fleet-ui-constants';
import { VisualComposerModal } from '../composer/visual-composer-modal';
import { FleetCursorPagination } from '../shared/fleet-cursor-pagination';
import { useRevisionLibrary } from './hooks/use-revision-library';
import { RawYamlEditorModal } from './raw-yaml-editor-modal';
import { RevisionCompareModal } from './revision-compare-modal';
import { RevisionDetailPanel } from './revision-detail-panel';
import { RevisionLibraryFilters } from './revision-library-filters';
import { RevisionLibraryTable } from './revision-library-table';

export default function RevisionLibraryView() {
  const router = useRouter();
  const { canReadFleet, canWriteFleetConfig, canExecuteRollout } =
    useFleetPermissions();
  const [compareOpen, setCompareOpen] = useState(false);

  const selectedRevisionId = useFleetStore((s) => s.selectedRevisionId);
  const setSelectedRevisionId = useFleetStore((s) => s.setSelectedRevisionId);
  const setSelectedDeployRevisionId = useFleetStore(
    (s) => s.setSelectedDeployRevisionId
  );
  const openRawYamlModal = useFleetStore((s) => s.openRawYamlModal);
  const openComposerModal = useFleetStore((s) => s.openComposerModal);

  const library = useRevisionLibrary(canReadFleet);

  function handleBulkDeploy(config: FleetConfigurationSummary) {
    setSelectedDeployRevisionId(config.latest_revision_id);
    router.push(FLEET_ROUTES.deployments);
  }

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
        <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
          Configuration Library
        </h1>
        {canReadFleet ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <GitCompareArrows className="size-3.5" aria-hidden="true" />
              <span>Compare</span>
            </button>
            {canWriteFleetConfig ? (
              <>
                <button
                  type="button"
                  onClick={() => openRawYamlModal()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <FileCode2 className="size-3.5" aria-hidden="true" />
                  <span>New from YAML</span>
                </button>
                <button
                  type="button"
                  onClick={() => openComposerModal()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Layers className="size-3.5" aria-hidden="true" />
                  <span>Visual Composer</span>
                </button>
              </>
            ) : null}
          </div>
        ) : null}
      </header>

      <div className="flex flex-1 min-h-0 flex-col gap-3.5 overflow-hidden p-5">
        {!canReadFleet ? (
          <p
            role="alert"
            className="rounded-lg border border-border bg-surface-1 p-6 text-sm text-muted-foreground"
          >
            You do not have permission to view the Configuration Library.
          </p>
        ) : (
          <>
            <div className="shrink-0 space-y-3">
              <RevisionLibraryFilters
                platform={library.platform}
                source={library.source}
                searchValue={library.searchValue}
                isExactLookup={library.isExactUuidLookup}
                onPlatformChange={(next) => {
                  library.setPlatform(next);
                  library.pagination.reset();
                  setSelectedRevisionId(null);
                }}
                onSourceChange={(next) => {
                  library.setSource(next);
                  library.pagination.reset();
                  setSelectedRevisionId(null);
                }}
                onSearchChange={(val) => {
                  library.setSearchValue(val);
                  library.pagination.reset();
                  setSelectedRevisionId(null);
                }}
              />

              {library.cloneError ? (
                <p
                  role="alert"
                  className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
                >
                  {library.cloneError}
                </p>
              ) : null}
            </div>

            <div className="flex flex-1 min-h-0 flex-col">
              <RevisionLibraryTable
                configurations={library.visibleConfigurations}
                selectedRevisionId={selectedRevisionId}
                cloningId={library.cloningId}
                isLoading={library.tableLoading}
                isError={library.tableError}
                error={library.tableErrorObj}
                isFetching={library.tableFetching}
                canWriteConfig={canWriteFleetConfig}
                canDeploy={canExecuteRollout}
                onRetry={library.retry}
                onSelect={(configId) =>
                  router.push(FLEET_ROUTES.configurationDetail(configId))
                }
                onClone={(cfg) => void library.handleCloneRaw(cfg)}
                onCloneToComposer={(cfg) =>
                  void library.handleCloneToComposer(cfg)
                }
                onDeploy={handleBulkDeploy}
                onCreate={() => openRawYamlModal()}
              />
            </div>

            {!library.isExactUuidLookup ? (
              <div className="shrink-0">
                <FleetCursorPagination
                  pageIndex={library.pagination.pageIndex}
                  itemCount={library.visibleConfigurations.length}
                  hasPrevious={library.pagination.hasPrevious}
                  nextCursor={library.pagination.nextCursor}
                  canQuery={canReadFleet}
                  isLoading={library.tableLoading}
                  isFetching={library.pagination.isFetching}
                  isError={library.pagination.isError}
                  onPrevious={library.pagination.goToPrevious}
                  onNext={() =>
                    library.pagination.goToNext(library.pagination.nextCursor)
                  }
                />
              </div>
            ) : null}
          </>
        )}
      </div>

      {selectedRevisionId && canReadFleet ? (
        <RevisionDetailPanel
          key={selectedRevisionId}
          revisionId={selectedRevisionId}
          onClose={() => setSelectedRevisionId(null)}
        />
      ) : null}

      {compareOpen && canReadFleet ? (
        <RevisionCompareModal
          initialBaseId={
            library.visibleConfigurations[1]?.latest_revision_id ?? ''
          }
          initialTargetId={
            library.visibleConfigurations[0]?.latest_revision_id ?? ''
          }
          onClose={() => setCompareOpen(false)}
        />
      ) : null}

      {canWriteFleetConfig ? (
        <>
          <RawYamlEditorModal />
          <VisualComposerModal />
        </>
      ) : null}
    </div>
  );
}
