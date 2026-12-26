'use client';

import { Code2, Loader2, X } from 'lucide-react';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';

interface ConfigBuilderYamlPreviewModalProps {
  yaml: string;
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
  onContinueInRawYaml: () => void;
}

export function ConfigBuilderYamlPreviewModal({
  yaml,
  isLoading,
  error,
  onClose,
  onContinueInRawYaml,
}: ConfigBuilderYamlPreviewModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compiled YAML Preview"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]"
    >
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-border bg-surface-1 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold text-foreground">
              Compiled YAML Preview
            </h2>
            <p className="text-xs text-muted-foreground">
              One-way preview compiled from your Visual Builder draft.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close YAML preview"
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-surface-2 hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {isLoading ? (
            <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin text-primary" />
              <span>Compiling with Fleet Manager…</span>
            </div>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="rounded-md border border-amber/40 bg-amber/10 px-3 py-2 text-xs text-amber"
            >
              {error} Showing local preview below.
            </p>
          ) : null}

          <FleetCodeViewer
            content={yaml}
            title="preview.yaml"
            language="yaml"
            maxHeightClass="max-h-[58vh]"
            emptyLabel="Add at least one receiver and pipeline to preview YAML."
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-surface-1 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8.5 cursor-pointer items-center rounded-md border border-border bg-background px-3.5 text-xs font-medium text-foreground hover:bg-surface-2"
          >
            Close
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onContinueInRawYaml}
            className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Code2 className="size-3.5" aria-hidden="true" />
            <span>Continue in Raw YAML</span>
          </button>
        </div>
      </div>
    </div>
  );
}
