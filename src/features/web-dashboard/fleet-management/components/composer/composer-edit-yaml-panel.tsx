'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, ShieldAlert, Wand2 } from 'lucide-react';
import type { FleetCatalogComponent } from '@/types/fleet-config';
import { FLEET_SECRET_ENV_HINT } from '../../lib/fleet-composer-constants';
import {
  replaceSecretFindingWithEnv,
  resolveDiagnosticLine,
  type FleetSecretFinding,
  type FleetYamlSyntaxError,
} from '../../lib/fleet-yaml-ast';
import {
  computeYamlAssist,
  type FleetYamlSuggestion,
} from '../../lib/fleet-yaml-autocomplete';
import { RawYamlAutocompleteBar } from '../configurations/raw-yaml-autocomplete-bar';
import { RawYamlEditorField } from '../configurations/raw-yaml-editor-field';

interface ComposerEditYamlPanelProps {
  yaml: string;
  catalog: readonly FleetCatalogComponent[];
  syntaxErrors: readonly FleetYamlSyntaxError[];
  secretFindings: readonly FleetSecretFinding[];
  diagnostics: readonly string[];
  onYamlEdit: (_next: string) => void;
}

/**
 * Full-featured Edit YAML sub-pane inside Visual Composer with AST SecretGuard
 * 1-click env conversion, cursor-aware autocomplete, and clickable line jumps.
 */
export function ComposerEditYamlPanel({
  yaml,
  catalog,
  syntaxErrors,
  secretFindings,
  diagnostics,
  onYamlEdit,
}: ComposerEditYamlPanelProps) {
  const [cursorOffset, setCursorOffset] = useState(0);
  const [jumpTarget, setJumpTarget] = useState<{
    line: number;
    nonce: number;
  } | null>(null);

  const assist = useMemo(
    () => computeYamlAssist(yaml, cursorOffset, catalog),
    [catalog, cursorOffset, yaml]
  );

  const diagnosticItems = useMemo(
    () =>
      diagnostics.map((msg) => ({
        msg,
        line: resolveDiagnosticLine(yaml, msg),
      })),
    [diagnostics, yaml]
  );

  const errorLines = useMemo(
    () => [
      ...syntaxErrors.map((err) => err.line),
      ...diagnosticItems
        .map((item) => item.line)
        .filter((line): line is number => line !== null),
    ],
    [diagnosticItems, syntaxErrors]
  );

  const warningLines = useMemo(
    () => secretFindings.map((item) => item.line),
    [secretFindings]
  );

  function jumpToLine(line: number) {
    setJumpTarget((prev) => ({
      line,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }

  function handlePickSuggestion(suggestion: FleetYamlSuggestion) {
    const [start, end] = assist.replaceRange;
    const nextYaml =
      yaml.slice(0, start) + suggestion.insertText + yaml.slice(end);
    const nextOffset = start + suggestion.insertText.length;
    const nextLine = nextYaml.slice(0, nextOffset).split('\n').length;
    onYamlEdit(nextYaml);
    setCursorOffset(nextOffset);
    jumpToLine(nextLine);
  }

  function handleApplySecretFix(finding: FleetSecretFinding) {
    const nextYaml = replaceSecretFindingWithEnv(yaml, finding);
    onYamlEdit(nextYaml);
    jumpToLine(finding.line);
  }

  return (
    <div className="space-y-2.5">
      <RawYamlEditorField
        value={yaml}
        onChange={onYamlEdit}
        warningLines={warningLines}
        errorLines={errorLines}
        jumpTarget={jumpTarget}
        onCursorChange={setCursorOffset}
        heightClass="h-[36vh]"
      />

      <RawYamlAutocompleteBar
        contextHint={assist.contextHint}
        suggestions={assist.suggestions}
        onPick={handlePickSuggestion}
      />

      {syntaxErrors.length > 0 ? (
        <div
          role="alert"
          className="space-y-1.5 rounded-md border border-critical/40 bg-critical/10 p-2.5 text-xs"
        >
          <div className="flex items-center gap-1.5 font-semibold text-critical">
            <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
            <span>YAML syntax errors ({syntaxErrors.length})</span>
          </div>
          <ul className="space-y-1" aria-label="YAML syntax errors">
            {syntaxErrors.map((err, index) => (
              <li
                key={`${err.line}-${err.col}-${index}`}
                className="flex items-start gap-2 font-mono text-foreground"
              >
                <button
                  type="button"
                  onClick={() => jumpToLine(err.line)}
                  className="shrink-0 cursor-pointer rounded border border-critical/40 bg-background px-1.5 py-0.5 tabular-nums text-critical hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  L{err.line}:{err.col}
                </button>
                <span className="break-words">{err.message}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {secretFindings.length > 0 ? (
        <div
          role="status"
          className="space-y-2 rounded-md border border-amber/40 bg-amber/10 p-2.5 text-xs text-amber"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Possible literal secrets ({secretFindings.length})</span>
          </div>
          <p className="text-foreground">
            Use <span className="font-mono">{FLEET_SECRET_ENV_HINT}</span>{' '}
            instead of plaintext credentials:
          </p>
          <ul className="space-y-1.5" aria-label="Detected plaintext secrets">
            {secretFindings.map((finding) => (
              <li
                key={`${finding.line}:${finding.path}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber/30 bg-background/80 px-2 py-1.5"
              >
                <div className="flex min-w-0 items-center gap-2 font-mono">
                  <button
                    type="button"
                    onClick={() => jumpToLine(finding.line)}
                    className="shrink-0 cursor-pointer rounded border border-amber/40 bg-surface-1 px-1.5 py-0.5 tabular-nums text-amber hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    L{finding.line}
                  </button>
                  <span
                    className="truncate text-foreground"
                    title={finding.path}
                  >
                    {finding.path}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleApplySecretFix(finding)}
                  className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded border border-primary/40 bg-primary/10 px-2 font-mono text-xs font-medium text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Wand2 className="size-3" aria-hidden="true" />
                  <span>{`Use \${env:${finding.suggestedEnvVar}}`}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {diagnosticItems.length > 0 ? (
        <ul
          aria-label="Compiler diagnostics"
          className="space-y-1.5 rounded-md border border-border bg-background p-2.5 font-mono text-xs text-muted-foreground"
        >
          {diagnosticItems.map((item, index) => (
            <li key={index} className="flex items-start gap-2">
              {item.line !== null ? (
                <button
                  type="button"
                  onClick={() => jumpToLine(item.line!)}
                  className="shrink-0 cursor-pointer rounded border border-critical/40 bg-surface-1 px-1.5 py-0.5 tabular-nums text-critical hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  L{item.line}
                </button>
              ) : null}
              <span className="break-words text-foreground">{item.msg}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
