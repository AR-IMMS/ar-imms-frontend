'use client';

import { useRef, useState } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useFleetStore,
  type ComposerModalState,
} from '../../hooks/useFleetStore';
import { FleetConfirmDialog } from '../shared/fleet-confirm-dialog';
import { useFilterMenuDismiss } from '../shared/fleet-filter-menu';
import { ComposerCatalogRail } from './composer-catalog-rail';
import { ComposerFormWorkspace } from './composer-form-workspace';
import { ComposerGraphWorkspace } from './composer-graph-workspace';
import { ComposerHybridBanner } from './composer-hybrid-banner';
import { ComposerPreviewPane } from './composer-preview-pane';
import { ComposerTemplatePicker } from './composer-template-picker';
import { ComposerToolbar } from './composer-toolbar';
import { useComposerSession } from './hooks/use-composer-session';

export function VisualComposerModal() {
  const composerModalState = useFleetStore((s) => s.composerModalState);
  return composerModalState.isOpen ? (
    <VisualComposerContent initialState={composerModalState} />
  ) : null;
}

function VisualComposerContent({
  initialState,
}: {
  initialState: ComposerModalState;
}) {
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [confirmRawOpen, setConfirmRawOpen] = useState(false);
  const templateMenuRef = useRef<HTMLDivElement>(null);
  useFilterMenuDismiss(templateMenuRef, templatesOpen, () =>
    setTemplatesOpen(false)
  );

  const session = useComposerSession(initialState);

  return (
    <ModalLayout
      title="Visual Composer"
      maxWidth="max-w-7xl"
      isPending={session.isSaving || confirmRawOpen || templatesOpen}
      onClose={session.closeComposerModal}
    >
      <ComposerToolbar
        description={session.description}
        mode={session.mode}
        canValidate={session.canValidate}
        canSave={session.canSave}
        isValidating={session.isValidating}
        isSaving={session.isSaving}
        saveLabel={session.saveLabel}
        templateContainerRef={templateMenuRef}
        onDescriptionChange={session.setDescription}
        onModeChange={session.setMode}
        onToggleTemplates={() => setTemplatesOpen((open) => !open)}
        templatePanel={
          templatesOpen ? (
            <ComposerTemplatePicker
              hasDraft={session.hasDraft}
              onInstantiated={(result) => {
                session.onInstantiated(result);
                setTemplatesOpen(false);
              }}
            />
          ) : null
        }
        onValidate={session.onValidate}
        onSave={session.onSave}
        onSwitchToRaw={() => {
          session.clearSwitchError();
          setConfirmRawOpen(true);
        }}
      />

      <ComposerHybridBanner
        sourceNote={initialState.sourceNote}
        preservedItems={session.preservedItems}
        onDropPreserved={session.onDropPreserved}
      />

      <div className="grid h-[65vh] min-h-0 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(240px,24fr)_minmax(0,43fr)_minmax(320px,33fr)] lg:overflow-hidden">
        <ComposerCatalogRail
          components={session.catalog}
          {...(session.catalogQuery.data?.data.catalog_version
            ? { catalogVersion: session.catalogQuery.data.data.catalog_version }
            : {})}
          isLoading={session.catalogQuery.isLoading}
          error={session.catalogQuery.error}
          onRetry={() => void session.catalogQuery.refetch()}
          onAdd={session.onAddComponent}
        />

        <div className="custom-scrollbar min-h-0 overflow-y-auto bg-background p-4">
          {session.mode === 'graph' ? (
            <ComposerGraphWorkspace {...session.workspace} />
          ) : (
            <ComposerFormWorkspace {...session.workspace} />
          )}
        </div>

        <ComposerPreviewPane
          yaml={session.activeYaml}
          catalog={session.catalog}
          yamlMode={session.yamlMode}
          status={session.status}
          canValidate={session.canValidate}
          requiredComponents={session.requiredComponents}
          diagnostics={session.diagnostics}
          error={session.error}
          secretWarnings={session.secretWarnings}
          secretFindings={session.secretFindings}
          syntaxErrors={session.syntaxErrors}
          onYamlModeChange={session.onYamlModeChange}
          onYamlEdit={session.onYamlEdit}
          onOpenRaw={session.onOpenRaw}
        />
      </div>

      {confirmRawOpen ? (
        <FleetConfirmDialog
          title="Switch to Raw YAML"
          description="Opens the current YAML draft in the full Raw YAML Revision editor."
          confirmLabel="Switch to Raw YAML"
          tone="amber"
          isPending={session.switchPending}
          {...(session.switchError
            ? { errorMessage: session.switchError }
            : {})}
          onCancel={() => setConfirmRawOpen(false)}
          onConfirm={() => void session.onConfirmSwitch()}
        />
      ) : null}
    </ModalLayout>
  );
}
