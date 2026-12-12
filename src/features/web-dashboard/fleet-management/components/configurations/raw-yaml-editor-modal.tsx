'use client';

import { useMemo, useState } from 'react';
import { Save, ShieldCheck } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useCreateRawFleetRevisionMutation,
  useValidateRawFleetYamlMutation,
} from '@/hooks/fleet/use-fleet-config-mutations';
import { useFleetCatalogComponentsQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { useFleetStore } from '../../hooks/useFleetStore';
import { computeYamlAssist } from '../../lib/fleet-yaml-autocomplete';
import {
  findYamlSecretFindings,
  inspectYamlSyntax,
  replaceSecretFindingWithEnv,
  resolveDiagnosticLine,
} from '../../lib/fleet-yaml-ast';
import { RawYamlAutocompleteBar } from './raw-yaml-autocomplete-bar';
import { RawYamlDiagnosticsPanel } from './raw-yaml-diagnostics-panel';
import { RawYamlEditorField } from './raw-yaml-editor-field';

export function RawYamlEditorModal() {
  const state = useFleetStore((s) => s.rawYamlModalState);
  return state.isOpen ? (
    <RawYamlEditorContent
      initialYaml={state.initialYaml ?? ''}
      initialDescription={state.initialDescription ?? ''}
      sourceNote={state.sourceNote}
    />
  ) : null;
}

interface RawYamlEditorContentProps {
  initialYaml: string;
  initialDescription: string;
  sourceNote: string | undefined;
}

function RawYamlEditorContent({
  initialYaml,
  initialDescription,
  sourceNote,
}: RawYamlEditorContentProps) {
  const closeRawYamlModal = useFleetStore((s) => s.closeRawYamlModal);
  const setSelectedRevisionId = useFleetStore((s) => s.setSelectedRevisionId);

  const [yaml, setYaml] = useState(initialYaml);
  const [description, setDescription] = useState(initialDescription);
  const [validatedYaml, setValidatedYaml] = useState<string | null>(null);
  const [cursorOffset, setCursorOffset] = useState(0);
  const [jumpTarget, setJumpTarget] = useState<{
    line: number;
    nonce: number;
  } | null>(null);

  const catalogQuery = useFleetCatalogComponentsQuery({}, true);
  const validate = useValidateRawFleetYamlMutation();
  const create = useCreateRawFleetRevisionMutation();

  const syntaxErrors = useMemo(() => inspectYamlSyntax(yaml), [yaml]);
  const secretFindings = useMemo(() => findYamlSecretFindings(yaml), [yaml]);
  const assist = useMemo(
    () =>
      computeYamlAssist(
        yaml,
        cursorOffset,
        catalogQuery.data?.data.items ?? []
      ),
    [catalogQuery.data?.data.items, cursorOffset, yaml]
  );
  const result = validate.data?.data;

  const diagnosticErrorLines = useMemo(() => {
    if (!result || result.valid) {
      return [];
    }
    return result.diagnostics
      .map((msg) => resolveDiagnosticLine(yaml, msg))
      .filter((line): line is number => line !== null);
  }, [result, yaml]);

  const errorLines = useMemo(
    () => [...syntaxErrors.map((err) => err.line), ...diagnosticErrorLines],
    [diagnosticErrorLines, syntaxErrors]
  );
  const warningLines = useMemo(
    () => secretFindings.map((item) => item.line),
    [secretFindings]
  );

  const hasSyntaxErrors = syntaxErrors.length > 0;
  const canSave =
    !hasSyntaxErrors && validatedYaml === yaml && yaml.trim().length > 0;

  function handleValidate() {
    if (hasSyntaxErrors) {
      return;
    }
    const submitted = yaml;
    create.reset();
    validate.mutate(
      { raw_yaml: submitted },
      {
        onSuccess: ({ data }) =>
          setValidatedYaml(data.valid ? submitted : null),
        onError: () => setValidatedYaml(null),
      }
    );
  }

  function handleSave() {
    create.mutate(
      {
        raw_yaml: yaml,
        ...(description.trim() ? { description: description.trim() } : {}),
      },
      {
        onSuccess: ({ data }) => {
          setSelectedRevisionId(data.revision_id);
          closeRawYamlModal();
        },
      }
    );
  }

  const saveError = create.isError
    ? isApiError(create.error)
      ? create.error.message
      : 'Failed to save revision.'
    : null;

  return (
    <ModalLayout
      title="Raw YAML Revision"
      maxWidth="max-w-5xl"
      isPending={create.isPending}
      onClose={closeRawYamlModal}
    >
      <div className="custom-scrollbar space-y-4 overflow-y-auto p-6">
        {sourceNote ? (
          <p className="rounded-md border border-border bg-surface-2/60 px-3 py-2 text-xs text-muted-foreground">
            {sourceNote}
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="raw-yaml-description"
                className="block text-xs font-medium text-muted-foreground"
              >
                Description
              </label>
              <input
                id="raw-yaml-description"
                type="text"
                value={description}
                placeholder="What does this configuration do? (optional)"
                onChange={(event) => setDescription(event.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <RawYamlEditorField
              value={yaml}
              onChange={(next) => {
                setYaml(next);
                create.reset();
              }}
              warningLines={warningLines}
              errorLines={errorLines}
              jumpTarget={jumpTarget}
              onCursorChange={setCursorOffset}
              disabled={create.isPending}
            />

            <RawYamlAutocompleteBar
              contextHint={assist.contextHint}
              suggestions={assist.suggestions}
              onPick={(suggestion) => {
                const [start, end] = assist.replaceRange;
                const nextYaml =
                  yaml.slice(0, start) +
                  suggestion.insertText +
                  yaml.slice(end);
                const nextOffset = start + suggestion.insertText.length;
                const nextLine = nextYaml
                  .slice(0, nextOffset)
                  .split('\n').length;
                setYaml(nextYaml);
                setCursorOffset(nextOffset);
                setJumpTarget((prev) => ({
                  line: nextLine,
                  nonce: (prev?.nonce ?? 0) + 1,
                }));
                create.reset();
              }}
            />
          </div>

          <div className="space-y-2">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
              Validation Diagnostics
            </h3>
            <RawYamlDiagnosticsPanel
              yaml={yaml}
              result={result}
              error={validate.error}
              isPending={validate.isPending}
              isStale={Boolean(result) && validate.variables?.raw_yaml !== yaml}
              syntaxErrors={syntaxErrors}
              secretFindings={secretFindings}
              onJumpToLine={(line) =>
                setJumpTarget((prev) => ({
                  line,
                  nonce: (prev?.nonce ?? 0) + 1,
                }))
              }
              onApplySecretFix={(finding) => {
                setYaml((prev) => replaceSecretFindingWithEnv(prev, finding));
                setJumpTarget((prev) => ({
                  line: finding.line,
                  nonce: (prev?.nonce ?? 0) + 1,
                }));
                create.reset();
              }}
            />
          </div>
        </div>

        {saveError ? (
          <p
            role="alert"
            className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
          >
            {saveError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span className="text-xs text-muted-foreground">
            {hasSyntaxErrors
              ? 'Fix YAML syntax errors before validating.'
              : canSave
                ? 'Validated — ready to save as an immutable revision.'
                : 'Validate the current YAML to enable saving.'}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={closeRawYamlModal}
              disabled={create.isPending}
              className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleValidate}
              disabled={
                !yaml.trim() ||
                hasSyntaxErrors ||
                validate.isPending ||
                create.isPending
              }
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShieldCheck
                className="size-3.5 text-primary"
                aria-hidden="true"
              />
              <span>{validate.isPending ? 'Validating…' : 'Validate'}</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!canSave || create.isPending}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="size-3.5" aria-hidden="true" />
              <span>{create.isPending ? 'Saving…' : 'Save Revision'}</span>
            </button>
          </div>
        </div>
      </div>
    </ModalLayout>
  );
}
