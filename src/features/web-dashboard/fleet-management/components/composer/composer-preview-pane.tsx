'use client';

import {
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  ShieldAlert,
} from 'lucide-react';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  FleetCatalogComponent,
  FleetComponentRef,
} from '@/types/fleet-config';
import { FLEET_SECRET_ENV_HINT } from '../../lib/fleet-composer-constants';
import { FLEET_COMPOSER_PREVIEW_PLACEHOLDER } from '../../lib/fleet-constants';
import type {
  FleetSecretFinding,
  FleetYamlSyntaxError,
} from '../../lib/fleet-yaml-ast';
import {
  formatComponentRef,
  isFallbackRawYamlError,
  isFleetFeatureNotImplementedError,
  isSecretLiteralRejectedError,
} from '../../lib/fleet-utils';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';
import { FleetEnvVarsList } from '../shared/fleet-env-vars-list';
import { ComposerEditYamlPanel } from './composer-edit-yaml-panel';

export type ComposerPreviewStatus = 'idle' | 'valid' | 'stale';
export type ComposerYamlPaneMode = 'preview' | 'edit';

interface ComposerPreviewPaneProps {
  yaml: string;
  catalog: readonly FleetCatalogComponent[];
  yamlMode: ComposerYamlPaneMode;
  status: ComposerPreviewStatus;
  canValidate: boolean;
  requiredComponents: FleetComponentRef[];
  referencedEnvVars?: string[];
  diagnostics: string[];
  error: unknown;
  secretWarnings: string[];
  secretFindings: readonly FleetSecretFinding[];
  syntaxErrors: readonly FleetYamlSyntaxError[];
  onYamlModeChange: (_mode: ComposerYamlPaneMode) => void;
  onYamlEdit: (_next: string) => void;
  onOpenRaw: () => void;
}

const STATUS_COPY: Record<ComposerPreviewStatus, string> = {
  idle: 'Not validated',
  valid: 'Dry-run valid',
  stale: 'Preview not validated — run Validate',
};

function describeError(error: unknown): {
  title: string;
  body: string;
  fallback: boolean;
} | null {
  if (!error) {
    return null;
  }
  if (!isApiError(error)) {
    return {
      title: 'Request failed',
      body: 'Unexpected error.',
      fallback: false,
    };
  }
  if (isSecretLiteralRejectedError(error)) {
    return {
      title: 'Secret literal rejected',
      body: `${error.message} Replace literal values with ${FLEET_SECRET_ENV_HINT}.`,
      fallback: false,
    };
  }
  if (isFallbackRawYamlError(error)) {
    return {
      title: 'Composer cannot express this config',
      body: error.fallback
        ? `${error.message} (${error.fallback})`
        : error.message,
      fallback: true,
    };
  }
  if (isFleetFeatureNotImplementedError(error)) {
    return {
      title: 'Not available yet',
      body: error.branchTag
        ? `${error.message} (branch ${error.branchTag})`
        : error.message,
      fallback: false,
    };
  }
  return {
    title: 'Validation / Compile failed',
    body: error.message,
    fallback: false,
  };
}

export function ComposerPreviewPane({
  yaml,
  catalog,
  yamlMode,
  status,
  canValidate,
  requiredComponents,
  referencedEnvVars = [],
  diagnostics,
  error,
  secretWarnings,
  secretFindings,
  syntaxErrors,
  onYamlModeChange,
  onYamlEdit,
  onOpenRaw,
}: ComposerPreviewPaneProps) {
  const failure = describeError(error);
  const isEditMode = yamlMode === 'edit';

  return (
    <div className="custom-scrollbar flex min-h-0 flex-col gap-3 overflow-y-auto border-t border-border bg-surface-1 p-3 lg:border-l lg:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className={`flex min-w-0 flex-1 items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
            status === 'valid'
              ? 'border-neon-green/35 bg-neon-green/10 text-neon-green'
              : status === 'stale'
                ? 'border-amber/40 bg-amber/10 text-amber'
                : 'border-border bg-background text-muted-foreground'
          }`}
        >
          {status === 'valid' ? (
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{STATUS_COPY[status]}</span>
        </div>

        <div
          role="group"
          aria-label="Live YAML mode"
          className="inline-flex shrink-0 rounded-md border border-border bg-background p-0.5 text-xs"
        >
          {(
            [
              { id: 'preview', label: 'Preview' },
              { id: 'edit', label: 'Edit YAML' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={yamlMode === item.id}
              onClick={() => onYamlModeChange(item.id)}
              className={`h-7 cursor-pointer rounded px-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                yamlMode === item.id
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {!isEditMode && syntaxErrors.length > 0 ? (
        <div
          role="alert"
          className="rounded-md border border-critical/40 bg-critical/10 p-2.5 font-mono text-xs text-critical"
        >
          L{syntaxErrors[0].line}:{syntaxErrors[0].col} ·{' '}
          {syntaxErrors[0].message}
        </div>
      ) : null}

      {failure ? (
        <div
          role="alert"
          className="space-y-2 rounded-md border border-critical/40 bg-critical/10 p-3 text-xs text-critical"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="size-3.5" aria-hidden="true" />
            <span>{failure.title}</span>
          </div>
          <p className="text-foreground">{failure.body}</p>
          {failure.fallback ? (
            <button
              type="button"
              onClick={onOpenRaw}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-foreground hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <FileCode2 className="size-3.5" aria-hidden="true" />
              <span>Continue in Raw YAML</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {!canValidate && status === 'idle' && !failure ? (
        <p className="rounded-md border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
          Add at least one receiver, one exporter, and one pipeline to validate.
        </p>
      ) : null}

      {!isEditMode && secretWarnings.length > 0 ? (
        <div
          role="status"
          className="rounded-md border border-amber/40 bg-amber/10 p-3 text-xs text-amber"
        >
          Literal secrets detected in:{' '}
          <span className="font-mono">{secretWarnings.join(', ')}</span>. Use{' '}
          <span className="font-mono">{FLEET_SECRET_ENV_HINT}</span>.
        </div>
      ) : null}

      {requiredComponents.length > 0 ? (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-foreground">
            Required components
          </div>
          <div className="flex flex-wrap gap-1.5">
            {requiredComponents.map((item) => {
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

      {referencedEnvVars.length > 0 ? (
        <div className="overflow-hidden rounded-md border border-border bg-background">
          <div className="border-b border-border px-3 py-1.5 text-xs font-semibold text-foreground">
            Referenced Environment Variables ({referencedEnvVars.length})
          </div>
          <FleetEnvVarsList envVars={referencedEnvVars} />
        </div>
      ) : null}

      {!isEditMode && diagnostics.length > 0 ? (
        <ul
          aria-label="Compiler diagnostics"
          className="space-y-1 rounded-md border border-border bg-background p-2.5 font-mono text-xs text-muted-foreground"
        >
          {diagnostics.map((msg, index) => (
            <li key={index} className="break-words">
              {msg}
            </li>
          ))}
        </ul>
      ) : null}

      {isEditMode ? (
        <ComposerEditYamlPanel
          yaml={yaml}
          catalog={catalog}
          syntaxErrors={syntaxErrors}
          secretFindings={secretFindings}
          diagnostics={diagnostics}
          onYamlEdit={onYamlEdit}
        />
      ) : (
        <FleetCodeViewer
          title="Live OTel YAML (2-way sync)"
          content={yaml}
          emptyLabel={FLEET_COMPOSER_PREVIEW_PLACEHOLDER}
          maxHeightClass="max-h-[44vh]"
        />
      )}
    </div>
  );
}
