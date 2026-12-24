'use client';

import { GitBranch, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  FleetCatalogComponent,
  FleetComposerSignal,
  FleetConfigurationPlatform,
  FleetRawYamlValidationResult,
} from '@/types/fleet-config';
import type { PlatformCompatibilityResult } from '../../lib/fleet-config-builder-utils';
import { parseConfigPipelineGraph } from '../../lib/fleet-pipeline-graph-parser';
import {
  computeYamlAssist,
  type FleetYamlSuggestion,
} from '../../lib/fleet-yaml-autocomplete';
import type {
  FleetSecretFinding,
  FleetYamlSyntaxError,
} from '../../lib/fleet-yaml-ast';
import { ConfigPipelineFlowCanvas } from '../configurations/config-pipeline-flow-canvas';
import { RawYamlAutocompleteBar } from '../configurations/raw-yaml-autocomplete-bar';
import { RawYamlDiagnosticsPanel } from '../configurations/raw-yaml-diagnostics-panel';
import { RawYamlEditorField } from '../configurations/raw-yaml-editor-field';
import { ConfigBuilderPreSaveChecks } from './config-builder-inspector-panel';

interface ConfigBuilderRawYamlPaneProps {
  yaml: string;
  onChange: (_next: string) => void;
  catalog: FleetCatalogComponent[];
  platform: FleetConfigurationPlatform;
  platformCheck: PlatformCompatibilityResult;
  validationResult: FleetRawYamlValidationResult | undefined;
  validationError: unknown;
  isValidating: boolean;
  isValidated: boolean;
  lastValidateSucceeded: boolean | null;
  diagnostics: readonly string[];
  envVars: readonly string[];
  syntaxErrors: readonly FleetYamlSyntaxError[];
  secretFindings: readonly FleetSecretFinding[];
  jumpTarget: { line: number; nonce: number } | null;
  onJumpToLine: (_line: number) => void;
  onApplySecretFix: (_finding: FleetSecretFinding) => void;
}

const PREVIEW_SIGNALS: readonly FleetComposerSignal[] = [
  'metrics',
  'logs',
  'traces',
];

export function ConfigBuilderRawYamlPane({
  yaml,
  onChange,
  catalog,
  platform,
  platformCheck,
  validationResult,
  validationError,
  isValidating,
  isValidated,
  lastValidateSucceeded,
  diagnostics,
  envVars,
  syntaxErrors,
  secretFindings,
  jumpTarget,
  onJumpToLine,
  onApplySecretFix,
}: ConfigBuilderRawYamlPaneProps) {
  const [cursorOffset, setCursorOffset] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSignal, setPreviewSignal] =
    useState<FleetComposerSignal>('metrics');

  const assist = useMemo(
    () => computeYamlAssist(yaml, cursorOffset, catalog),
    [catalog, cursorOffset, yaml]
  );

  const parsedPreview = useMemo(
    () => (previewOpen ? parseConfigPipelineGraph(yaml) : null),
    [previewOpen, yaml]
  );

  const activePreviewPipeline = useMemo(() => {
    if (!parsedPreview || !parsedPreview.ok) {
      return null;
    }
    const matching = parsedPreview.data.pipelinesBySignal[previewSignal];
    if (matching.length > 0) {
      return matching[0];
    }
    return parsedPreview.data.allPipelines[0] ?? null;
  }, [parsedPreview, previewSignal]);

  const warningLines = useMemo(
    () => secretFindings.map((finding) => finding.line),
    [secretFindings]
  );
  const errorLines = useMemo(
    () => syntaxErrors.map((err) => err.line),
    [syntaxErrors]
  );

  function handlePickSuggestion(suggestion: FleetYamlSuggestion) {
    const [start, end] = assist.replaceRange;
    const next = `${yaml.slice(0, start)}${suggestion.insertText}${yaml.slice(end)}`;
    onChange(next);
    setCursorOffset(start + suggestion.insertText.length);
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background lg:flex-row">
      {/* Main editor + optional live preview */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-1/70 px-4 py-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono font-semibold text-foreground">
              config.yaml
            </span>
            <span className="font-mono text-[11px] tabular-nums">
              {yaml.split('\n').length} lines
            </span>
          </div>

          <button
            type="button"
            aria-pressed={previewOpen}
            onClick={() => setPreviewOpen((open) => !open)}
            className={`inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
              previewOpen
                ? 'border-primary/45 bg-primary/15 text-primary'
                : 'border-border bg-background text-muted-foreground hover:text-foreground'
            }`}
          >
            {previewOpen ? (
              <PanelRightClose className="size-3.5" aria-hidden="true" />
            ) : (
              <PanelRightOpen className="size-3.5" aria-hidden="true" />
            )}
            <GitBranch className="size-3.5" aria-hidden="true" />
            <span>Live Pipeline Preview</span>
          </button>
        </div>

        <div
          className={`flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-4 ${
            previewOpen ? 'xl:flex-row' : ''
          }`}
        >
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2.5">
            <RawYamlEditorField
              value={yaml}
              onChange={onChange}
              warningLines={warningLines}
              errorLines={errorLines}
              jumpTarget={jumpTarget}
              onCursorChange={setCursorOffset}
              heightClass="min-h-[320px] flex-1"
            />
            <div className="shrink-0">
              <RawYamlAutocompleteBar
                contextHint={assist.contextHint}
                suggestions={assist.suggestions}
                onPick={handlePickSuggestion}
              />
            </div>
          </div>

          {previewOpen ? (
            <div className="flex h-[320px] min-h-[280px] w-full shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-1 xl:h-full xl:w-[44%]">
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-1.5">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Read-only Preview
                </span>
                <div className="flex items-center gap-1">
                  {PREVIEW_SIGNALS.map((sig) => {
                    const count = parsedPreview?.ok
                      ? parsedPreview.data.pipelinesBySignal[sig].length
                      : 0;
                    const active =
                      activePreviewPipeline?.signal === sig ||
                      previewSignal === sig;
                    return (
                      <button
                        key={sig}
                        type="button"
                        onClick={() => setPreviewSignal(sig)}
                        className={`h-6 cursor-pointer rounded border px-2 font-mono text-[10px] capitalize transition-colors ${
                          active
                            ? 'border-primary/45 bg-primary/15 text-primary'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {sig}
                        {count > 0 ? ` (${count})` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative h-full min-h-[220px] flex-1">
                {!parsedPreview || !parsedPreview.ok ? (
                  <div className="flex h-full items-center justify-center p-4 text-center text-xs text-muted-foreground">
                    Fix YAML syntax to render the live pipeline preview.
                  </div>
                ) : activePreviewPipeline ? (
                  <ConfigPipelineFlowCanvas
                    pipeline={activePreviewPipeline}
                    nodesByKind={parsedPreview.data.nodes}
                    selectedNodeId={null}
                    layoutKey="split"
                    onToggleNode={() => {}}
                    onClearSelection={() => {}}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center p-4 text-center text-xs text-muted-foreground">
                    Add a `service.pipelines` block to visualize telemetry flow.
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Right checks & diagnostics sidebar */}
      <aside className="flex h-full min-h-0 w-full shrink-0 flex-col border-t border-border bg-surface-1 lg:w-[344px] lg:border-l lg:border-t-0">
        <div className="shrink-0 border-b border-border px-3.5 py-2.5">
          <h2 className="text-xs font-semibold tracking-tight text-foreground">
            Checks &amp; Diagnostics
          </h2>
        </div>

        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-3.5">
          <RawYamlDiagnosticsPanel
            yaml={yaml}
            result={validationResult}
            error={validationError}
            isPending={isValidating}
            isStale={!isValidated && Boolean(validationResult)}
            syntaxErrors={syntaxErrors}
            secretFindings={secretFindings}
            onJumpToLine={onJumpToLine}
            onApplySecretFix={onApplySecretFix}
          />
        </div>

        <ConfigBuilderPreSaveChecks
          platform={platform}
          platformCheck={platformCheck}
          isValidated={isValidated}
          lastValidateSucceeded={lastValidateSucceeded}
          diagnostics={diagnostics}
          validationError={validationError}
          envVars={envVars}
          secretWarningCount={secretFindings.length}
        />
      </aside>
    </div>
  );
}
