'use client';

import Link from 'next/link';
import { AlertCircle, ArrowLeft, CheckCircle2, X } from 'lucide-react';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { ConfigBuilderMode } from '../../lib/fleet-config-builder-utils';
import { FLEET_ROUTES } from '../../lib/fleet-ui-constants';
import { FleetConfirmDialog } from '../shared/fleet-confirm-dialog';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { ConfigBuilderBottomBar } from './config-builder-bottom-bar';
import { ConfigBuilderCatalogPanel } from './config-builder-catalog-panel';
import { ConfigBuilderFlowCanvas } from './config-builder-flow-canvas';
import { ConfigBuilderInspectorPanel } from './config-builder-inspector-panel';
import { ConfigBuilderRawYamlPane } from './config-builder-raw-yaml-pane';
import { ConfigBuilderTemplatesPane } from './config-builder-templates-pane';
import { ConfigBuilderTopBar } from './config-builder-top-bar';
import { ConfigBuilderYamlPreviewModal } from './config-builder-yaml-preview-modal';
import { useConfigBuilderSession } from './hooks/use-config-builder-session';

interface ConfigBuilderViewProps {
  lifecycle: 'create' | 'edit';
  configId?: string;
  initialMode?: ConfigBuilderMode;
  cloneFromConfigId?: string;
}

export function ConfigBuilderView({
  lifecycle,
  configId,
  initialMode,
  cloneFromConfigId,
}: ConfigBuilderViewProps) {
  const { canWriteFleetConfig } = useFleetPermissions();
  const session = useConfigBuilderSession({
    lifecycle,
    configId,
    initialMode,
    cloneFromConfigId,
  });

  if (!canWriteFleetConfig) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-background p-6">
        <div className="max-w-md space-y-4 rounded-lg border border-border bg-surface-1 p-6 text-center">
          <h1 className="text-base font-semibold text-foreground">
            Permission required
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Creating or editing Fleet Configurations requires{' '}
            <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-foreground">
              fleet:config:write
            </code>{' '}
            permission.
          </p>
          <Link
            href={FLEET_ROUTES.configurations}
            className="inline-flex h-8.5 items-center gap-1.5 rounded-md border border-border bg-background px-3.5 text-xs font-medium text-foreground hover:bg-surface-2"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Configuration Library</span>
          </Link>
        </div>
      </div>
    );
  }

  if (session.isLoadingInitial) {
    return (
      <div className="flex flex-1 flex-col bg-background p-6">
        <FleetTableSkeleton rows={8} />
      </div>
    );
  }

  if (session.initialLoadError) {
    return (
      <div className="flex flex-1 flex-col gap-4 bg-background p-6">
        <Link
          href={FLEET_ROUTES.configurations}
          className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Configuration Library</span>
        </Link>
        <FleetErrorState
          error={session.initialLoadError}
          onRetry={session.retryInitialLoad}
        />
      </div>
    );
  }

  const saveErrorMessage = session.saveError
    ? isApiError(session.saveError)
      ? session.saveError.message
      : 'Failed to save configuration.'
    : null;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <ConfigBuilderTopBar
        isEdit={session.isEdit}
        configId={session.configId}
        targetVersion={session.targetVersion}
        name={session.name}
        description={session.description}
        platform={session.platform}
        activeMode={session.activeMode}
        canValidate={session.canValidate}
        canSave={session.canSave}
        isValidated={session.isValidated}
        isValidating={session.isValidating}
        isSaving={session.isSaving}
        saveBlockerReason={session.saveBlockerReason}
        onNameChange={session.setName}
        onDescriptionChange={session.setDescription}
        onPlatformChange={session.setPlatform}
        onModeChange={session.handleRequestModeSwitch}
        onValidate={session.handleValidate}
        onSave={session.handleSave}
      />

      {saveErrorMessage ? (
        <div
          role="alert"
          className="flex shrink-0 items-center gap-2 border-b border-critical/40 bg-critical/10 px-4 py-2 text-xs text-critical"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 break-words">{saveErrorMessage}</span>
        </div>
      ) : null}

      {session.deduplicatedNotice ? (
        <div
          role="status"
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-primary/35 bg-primary/10 px-4 py-2 text-xs text-foreground"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              No changes detected — content matches{' '}
              <strong className="font-mono">
                v{session.deduplicatedNotice.version}
              </strong>{' '}
              (deduplicated).
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={FLEET_ROUTES.configurationDetail(
                session.deduplicatedNotice.configId
              )}
              className="rounded border border-primary/45 bg-background px-2.5 py-1 font-medium text-primary hover:bg-surface-2"
            >
              View Config Detail
            </Link>
            <button
              type="button"
              onClick={session.dismissDeduplicatedNotice}
              aria-label="Dismiss notice"
              className="inline-flex size-6 cursor-pointer items-center justify-center rounded text-muted-foreground hover:bg-surface-2 hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {session.catalogNotice ? (
        <div
          role="status"
          className="shrink-0 border-b border-amber/35 bg-amber/10 px-4 py-1.5 text-xs text-amber"
        >
          {session.catalogNotice}
        </div>
      ) : null}

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {session.activeMode === 'templates' ? (
          <ConfigBuilderTemplatesPane
            platform={session.platform}
            onInstantiated={session.handleTemplateInstantiated}
          />
        ) : session.activeMode === 'yaml' ? (
          <ConfigBuilderRawYamlPane
            yaml={session.rawYaml}
            onChange={session.handleRawYamlChange}
            catalog={session.catalog}
            platform={session.platform}
            platformCheck={session.platformCheck}
            validationResult={session.validationResult}
            validationError={session.validationError}
            isValidating={session.isValidating}
            isValidated={session.isValidated}
            lastValidateSucceeded={session.lastValidateSucceeded}
            diagnostics={session.validationDiagnostics}
            envVars={session.liveEnvVars}
            syntaxErrors={session.syntaxErrors}
            secretFindings={session.secretFindings}
            jumpTarget={session.jumpTarget}
            onJumpToLine={session.handleJumpToLine}
            onApplySecretFix={session.handleApplySecretFix}
          />
        ) : (
          <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
            <ConfigBuilderCatalogPanel
              components={session.catalog}
              catalogVersion={session.catalogQuery.data?.data.catalog_version}
              platform={session.platform}
              isLoading={session.catalogQuery.isLoading}
              error={session.catalogQuery.error}
              onRetry={() => void session.catalogQuery.refetch()}
              onAddComponent={session.handleAddComponent}
              onOpenTemplates={() =>
                session.handleRequestModeSwitch('templates')
              }
            />

            <ConfigBuilderFlowCanvas
              graph={session.graph}
              activeSignal={session.activeSignal}
              selectedNode={session.selectedNode}
              onSelectSignal={session.handleSelectSignal}
              onEnsurePipeline={session.handleEnsurePipeline}
              onSelectNode={session.setSelectedNode}
              onOpenTemplates={() =>
                session.handleRequestModeSwitch('templates')
              }
              onPreviewYaml={() => void session.handleOpenYamlPreview()}
            />

            <ConfigBuilderInspectorPanel
              graph={session.graph}
              catalog={session.catalog}
              activeSignal={session.activeSignal}
              selectedNode={session.selectedNode}
              platform={session.platform}
              platformCheck={session.platformCheck}
              isValidated={session.isValidated}
              lastValidateSucceeded={session.lastValidateSucceeded}
              diagnostics={session.validationDiagnostics}
              validationError={session.validationError}
              envVars={session.liveEnvVars}
              secretWarningCount={session.secretFindings.length}
              onConfigChange={session.handleConfigChange}
              onToggleWire={session.handleToggleWire}
              onMoveProcessor={session.handleMoveProcessor}
              onRemoveNode={session.handleRemoveNode}
            />
          </div>
        )}
      </main>

      <ConfigBuilderBottomBar
        isEdit={session.isEdit}
        changeNote={session.changeNote}
        onChangeNoteChange={session.setChangeNote}
        isValidated={session.isValidated}
        errorCount={session.errorCount}
        platformCompatible={session.platformCheck.compatible}
        activeMode={session.activeMode}
      />

      {session.yamlPreview.isOpen ? (
        <ConfigBuilderYamlPreviewModal
          yaml={session.yamlPreview.yaml}
          isLoading={session.yamlPreview.isLoading}
          error={session.yamlPreview.error}
          onClose={session.closeYamlPreview}
          onContinueInRawYaml={session.handleContinueInRawYamlFromPreview}
        />
      ) : null}

      {session.pendingModeSwitch ? (
        <FleetConfirmDialog
          title="Switch away from Raw YAML?"
          description={`Because two-way YAML-to-Visual sync is not supported, switching to ${
            session.pendingModeSwitch === 'templates'
              ? 'Templates'
              : 'Visual Builder'
          } will start from your visual draft or selected template instead of importing raw YAML edits.`}
          confirmLabel="Switch mode"
          tone="amber"
          isPending={false}
          onCancel={session.clearPendingModeSwitch}
          onConfirm={session.handleConfirmModeSwitch}
        />
      ) : null}
    </div>
  );
}
