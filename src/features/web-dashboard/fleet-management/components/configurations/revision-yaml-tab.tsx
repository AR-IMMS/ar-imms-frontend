'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useValidateRawFleetYamlMutation } from '@/hooks/fleet/use-fleet-config-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetRevision } from '@/types/fleet-config';
import {
  inspectYamlSyntax,
  resolveDiagnosticLine,
} from '../../lib/fleet-yaml-ast';
import { injectYamlHeaderComment } from '../../lib/fleet-yaml-metadata';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';

export function RevisionYamlTab({ revision }: { revision: FleetRevision }) {
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);
  const validate = useValidateRawFleetYamlMutation();
  const result = validate.data?.data;

  const syntaxErrors = useMemo(
    () => inspectYamlSyntax(revision.raw_yaml),
    [revision.raw_yaml]
  );
  const exportYaml = useMemo(
    () =>
      injectYamlHeaderComment(revision.raw_yaml, {
        mode: 'export',
        revisionId: revision.revision_id,
        sha256: revision.sha256,
        source: revision.source,
        status: revision.status,
        description: revision.description,
      }),
    [revision]
  );

  let validationBadge: React.ReactNode = null;
  if (validate.isError) {
    validationBadge = (
      <span className="inline-flex h-7 items-center gap-1 rounded border border-critical/40 bg-critical/10 px-2 font-mono text-xs font-medium text-critical">
        <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
        <span>Error</span>
      </span>
    );
  } else if (result) {
    if (result.valid) {
      validationBadge = (
        <span className="inline-flex h-7 items-center gap-1 rounded border border-neon-green/35 bg-neon-green/10 px-2 font-mono text-xs font-medium text-neon-green">
          <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Valid</span>
        </span>
      );
    } else {
      validationBadge = (
        <span className="inline-flex h-7 items-center gap-1 rounded border border-critical/40 bg-critical/10 px-2 font-mono text-xs font-medium tabular-nums text-critical">
          <XCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>
            {result.diagnostics.length > 0
              ? `Invalid · ${result.diagnostics.length} issues`
              : 'Invalid'}
          </span>
        </span>
      );
    }
  }

  const revalidateActions = (
    <>
      {validationBadge}
      <button
        type="button"
        onClick={() => {
          setHighlightedLine(null);
          validate.mutate({ raw_yaml: revision.raw_yaml });
        }}
        disabled={validate.isPending}
        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-1 px-2 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      >
        {validate.isPending ? (
          <Loader2
            className="size-3.5 animate-spin text-primary"
            aria-hidden="true"
          />
        ) : (
          <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
        )}
        <span>{validate.isPending ? 'Validating…' : 'Re-validate'}</span>
      </button>
    </>
  );

  const diagnostics = result?.diagnostics ?? [];
  const hasValidationErrors =
    syntaxErrors.length > 0 ||
    validate.isError ||
    Boolean(result && (!result.valid || diagnostics.length > 0));

  return (
    <div className="space-y-3">
      <FleetCodeViewer
        title={`revision-${revision.revision_id.slice(0, 8)}.yaml`}
        downloadFilename={`revision-${revision.revision_id.slice(0, 8)}.yaml`}
        content={revision.raw_yaml}
        downloadContent={exportYaml}
        highlightedLine={highlightedLine}
        maxHeightClass="min-h-[360px] max-h-[65vh]"
        extraActions={revalidateActions}
      />

      {hasValidationErrors ? (
        <div
          role="alert"
          aria-label="Validation diagnostics"
          className="space-y-2 rounded-lg border border-critical/40 bg-surface-1 p-3 text-xs"
        >
          <div className="font-mono font-semibold uppercase tracking-wider text-critical">
            Validation Issues
          </div>

          {validate.isError ? (
            <p className="text-critical">
              {isApiError(validate.error)
                ? validate.error.message
                : 'Validation request failed.'}
            </p>
          ) : null}

          {syntaxErrors.length > 0 ? (
            <ul className="space-y-1.5">
              {syntaxErrors.map((err, idx) => (
                <li
                  key={`syn-${err.line}-${idx}`}
                  className="flex items-start gap-2 font-mono text-foreground"
                >
                  <button
                    type="button"
                    onClick={() => setHighlightedLine(err.line)}
                    className="shrink-0 cursor-pointer rounded border border-critical/40 bg-critical/10 px-1.5 py-0.5 tabular-nums text-critical hover:bg-critical/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    L{err.line}:{err.col}
                  </button>
                  <span className="break-words">{err.message}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {diagnostics.length > 0 ? (
            <ul className="space-y-1.5">
              {diagnostics.map((message, idx) => {
                const line = resolveDiagnosticLine(revision.raw_yaml, message);
                return (
                  <li
                    key={`diag-${idx}`}
                    className="flex items-start gap-2 font-mono text-foreground"
                  >
                    {line ? (
                      <button
                        type="button"
                        onClick={() => setHighlightedLine(line)}
                        className="shrink-0 cursor-pointer rounded border border-critical/40 bg-critical/10 px-1.5 py-0.5 tabular-nums text-critical hover:bg-critical/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        L{line}
                      </button>
                    ) : null}
                    <span className="whitespace-pre-wrap break-words">
                      {message}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
