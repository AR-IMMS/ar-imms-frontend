'use client';

import { AlertCircle, CheckCircle2, FileText } from 'lucide-react';

interface ConfigBuilderBottomBarProps {
  isEdit: boolean;
  changeNote: string;
  onChangeNoteChange: (_next: string) => void;
  isValidated: boolean;
  errorCount: number;
  platformCompatible: boolean;
  activeMode: 'templates' | 'visual' | 'yaml';
  saveBlockerReason: string | null;
}

export function ConfigBuilderBottomBar({
  isEdit,
  changeNote,
  onChangeNoteChange,
  isValidated,
  errorCount,
  platformCompatible,
  activeMode,
  saveBlockerReason,
}: ConfigBuilderBottomBarProps) {
  const hasErrors = errorCount > 0 || !platformCompatible;

  return (
    <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-1 px-4 py-2">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <label
          htmlFor="config-builder-change-note"
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground"
        >
          <FileText className="size-3.5" aria-hidden="true" />
          <span>Change note:</span>
        </label>
        <input
          id="config-builder-change-note"
          type="text"
          maxLength={256}
          value={changeNote}
          placeholder={
            isEdit
              ? 'Describe what changed in this version…'
              : 'Initial baseline from host-metrics + host-logs templates'
          }
          onChange={(event) => onChangeNoteChange(event.target.value)}
          className="h-8 min-w-0 flex-1 max-w-xl rounded-md border border-input bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <span className="hidden shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground sm:inline">
          {changeNote.length}/256
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2 font-mono text-xs">
        {hasErrors ? (
          <span className="inline-flex items-center gap-1.5 text-critical">
            <AlertCircle className="size-3.5" aria-hidden="true" />
            <span>
              {errorCount} {errorCount === 1 ? 'error' : 'errors'}
            </span>
          </span>
        ) : activeMode === 'templates' ? (
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span
              className="size-2 rounded-full bg-muted-foreground/60"
              aria-hidden="true"
            />
            <span>Select templates to start</span>
          </span>
        ) : isValidated ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-400 light:text-emerald-700">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            <span>
              {saveBlockerReason ? saveBlockerReason : 'Draft ready · 0 errors'}
            </span>
          </span>
        ) : (
          <span
            title={saveBlockerReason ?? undefined}
            className="inline-flex items-center gap-1.5 text-amber"
          >
            <span className="size-2 rounded-full bg-amber" aria-hidden="true" />
            <span>Needs validation</span>
          </span>
        )}
      </div>
    </footer>
  );
}
