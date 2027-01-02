'use client';

import { AlertTriangle, CheckCircle2, ShieldAlert, Wand2 } from 'lucide-react';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetRawYamlValidationResult } from '@/types/fleet-config';
import { FLEET_SECRET_ENV_HINT } from '../../lib/fleet-composer-constants';
import {
  resolveDiagnosticLine,
  type FleetSecretFinding,
  type FleetYamlSyntaxError,
} from '../../lib/fleet-yaml-ast';
import {
  formatComponentRef,
  isSecretLiteralRejectedError,
} from '../../lib/fleet-utils';
import { FleetEnvVarsList } from '../shared/fleet-env-vars-list';

interface RawYamlDiagnosticsPanelProps {
  yaml: string;
  result: FleetRawYamlValidationResult | undefined;
  error: unknown;
  isPending: boolean;
  isStale: boolean;
  syntaxErrors: readonly FleetYamlSyntaxError[];
  secretFindings: readonly FleetSecretFinding[];
  onJumpToLine: (_line: number) => void;
  onApplySecretFix: (_finding: FleetSecretFinding) => void;
}

export function RawYamlDiagnosticsPanel({
  yaml,
  result,
  error,
  isPending,
  isStale,
  syntaxErrors,
  secretFindings,
  onJumpToLine,
  onApplySecretFix,
}: RawYamlDiagnosticsPanelProps) {
  const secretRejected = isSecretLiteralRejectedError(error);

  return (
    <div className="space-y-3">
      {syntaxErrors.length > 0 ? (
        <div
          role="alert"
          className="space-y-2 rounded-md border border-critical/40 bg-critical/10 p-3 text-xs"
        >
          <div className="flex items-center gap-1.5 font-semibold text-critical">
            <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
            <span>YAML syntax errors ({syntaxErrors.length})</span>
          </div>
          <ul className="space-y-1.5" aria-label="YAML syntax errors">
            {syntaxErrors.map((err, index) => (
              <li
                key={`${err.line}-${err.col}-${index}`}
                className="flex items-start gap-2 font-mono text-foreground"
              >
                <button
                  type="button"
                  onClick={() => onJumpToLine(err.line)}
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
          className="space-y-2 rounded-md border border-amber/40 bg-amber/10 p-3 text-xs text-amber"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Possible literal secrets ({secretFindings.length})</span>
          </div>
          <p className="text-foreground">
            Use <span className="font-mono">{FLEET_SECRET_ENV_HINT}</span>{' '}
            instead of plaintext credentials:
          </p>
          <ul className="space-y-1.5">
            {secretFindings.map((finding, index) => (
              <li
                key={`${finding.line}-${finding.path}-${index}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber/35 bg-background px-2 py-1.5 text-foreground"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onJumpToLine(finding.line)}
                    className="shrink-0 cursor-pointer rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-mono tabular-nums text-amber hover:bg-amber/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    L{finding.line}
                  </button>
                  <div className="min-w-0">
                    <span className="block truncate font-mono text-foreground">
                      {finding.path}
                    </span>
                    <span className="block truncate text-muted-foreground">
                      {finding.reason}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onApplySecretFix(finding)}
                  className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded border border-border bg-surface-1 px-2 font-mono text-xs text-primary transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Wand2 className="size-3" aria-hidden="true" />
                  <span>Use {`\${env:${finding.suggestedEnvVar}}`}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {isPending ? (
        <p className="font-mono text-xs text-muted-foreground">Validating…</p>
      ) : error ? (
        <div
          role="alert"
          className="space-y-1 rounded-md border border-critical/40 bg-critical/10 p-3 text-xs"
        >
          <div className="flex items-center gap-1.5 font-semibold text-critical">
            <ShieldAlert className="size-3.5" aria-hidden="true" />
            <span>
              {secretRejected ? 'Secret literal rejected' : 'Request failed'}
            </span>
          </div>
          <p className="text-foreground">
            {isApiError(error) ? error.message : 'Unexpected error.'}
            {secretRejected
              ? ` Replace literals with ${FLEET_SECRET_ENV_HINT}.`
              : ''}
          </p>
        </div>
      ) : result ? (
        <div className="space-y-3">
          <div
            className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold ${
              result.valid
                ? 'border-neon-green/35 bg-neon-green/10 text-neon-green'
                : 'border-critical/35 bg-critical/10 text-critical'
            }`}
          >
            {result.valid ? (
              <CheckCircle2 className="size-4" aria-hidden="true" />
            ) : (
              <AlertTriangle className="size-4" aria-hidden="true" />
            )}
            <span>
              {result.valid ? 'Valid configuration' : 'Validation failed'}
              {isStale ? ' (edited since)' : ''}
            </span>
          </div>

          {result.required_components.length > 0 ? (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-foreground">
                Required components
              </div>
              <div className="flex flex-wrap gap-1.5">
                {result.required_components.map((item) => {
                  const label = formatComponentRef(item);
                  return (
                    <span
                      key={label}
                      className="rounded border border-border bg-background px-2 py-0.5 font-mono text-xs text-foreground"
                    >
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}

          {result.referenced_env_vars &&
          result.referenced_env_vars.length > 0 ? (
            <div className="overflow-hidden rounded-md border border-border bg-background">
              <div className="border-b border-border px-3 py-1.5 text-xs font-semibold text-foreground">
                Referenced Environment Variables (
                {result.referenced_env_vars.length})
              </div>
              <FleetEnvVarsList envVars={result.referenced_env_vars} />
            </div>
          ) : null}

          {result.diagnostics.length > 0 ? (
            <ul className="space-y-1.5" aria-label="Diagnostics">
              {result.diagnostics.map((message, index) => {
                const line = resolveDiagnosticLine(yaml, message);
                return (
                  <li
                    key={index}
                    className="rounded-md border border-border bg-background p-2.5 font-mono text-xs text-foreground"
                  >
                    {line ? (
                      <button
                        type="button"
                        onClick={() => onJumpToLine(line)}
                        className="mb-1 mr-1.5 cursor-pointer rounded border border-critical/40 bg-critical/10 px-1.5 py-0.5 tabular-nums text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
      ) : (
        <p className="text-xs text-muted-foreground">
          Run Validate to check SecretGuard and native Collector validation.
        </p>
      )}
    </div>
  );
}
