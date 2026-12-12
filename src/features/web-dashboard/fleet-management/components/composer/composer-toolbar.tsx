'use client';

import type { ReactNode, RefObject } from 'react';
import { CheckCheck, FileCode2, LayoutTemplate, Save } from 'lucide-react';

export type ComposerMode = 'graph' | 'form';

const MODES: ReadonlyArray<{ value: ComposerMode; label: string }> = [
  { value: 'graph', label: 'Pipeline Graph' },
  { value: 'form', label: 'Visual Form' },
];

interface ComposerToolbarProps {
  description: string;
  mode: ComposerMode;
  canValidate: boolean;
  canSave: boolean;
  isValidating: boolean;
  isSaving: boolean;
  saveLabel?: string;
  templateContainerRef: RefObject<HTMLDivElement | null>;
  templatePanel: ReactNode;
  onDescriptionChange: (_value: string) => void;
  onModeChange: (_mode: ComposerMode) => void;
  onToggleTemplates: () => void;
  onValidate: () => void;
  onSave: () => void;
  onSwitchToRaw: () => void;
}

const SECONDARY_BUTTON =
  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50';

export function ComposerToolbar({
  description,
  mode,
  canValidate,
  canSave,
  isValidating,
  isSaving,
  saveLabel = 'Save Revision',
  templateContainerRef,
  templatePanel,
  onDescriptionChange,
  onModeChange,
  onToggleTemplates,
  onValidate,
  onSave,
  onSwitchToRaw,
}: ComposerToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface-1 px-4 py-2.5">
      <input
        type="text"
        aria-label="Revision description"
        placeholder="Description (optional)"
        value={description}
        onChange={(event) => onDescriptionChange(event.target.value)}
        className="h-8 min-w-48 flex-1 rounded-md border border-input bg-background px-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />

      <div ref={templateContainerRef} className="relative">
        <button
          type="button"
          onClick={onToggleTemplates}
          className={SECONDARY_BUTTON}
        >
          <LayoutTemplate
            className="size-3.5 text-primary"
            aria-hidden="true"
          />
          <span>Starter Templates</span>
        </button>
        {templatePanel}
      </div>

      <div
        role="group"
        aria-label="Composer mode"
        className="inline-flex rounded-md border border-border bg-background p-0.5"
      >
        {MODES.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={mode === item.value}
            onClick={() => onModeChange(item.value)}
            className={`h-7 cursor-pointer rounded px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              mode === item.value
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onSwitchToRaw}
        className={SECONDARY_BUTTON}
      >
        <FileCode2 className="size-3.5" aria-hidden="true" />
        <span>Switch to Raw YAML</span>
      </button>
      <button
        type="button"
        onClick={onValidate}
        disabled={!canValidate || isValidating || isSaving}
        className={SECONDARY_BUTTON}
      >
        <CheckCheck className="size-3.5" aria-hidden="true" />
        <span>{isValidating ? 'Validating…' : 'Validate (Dry Run)'}</span>
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={!canSave || isSaving}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Save className="size-3.5" aria-hidden="true" />
        <span>{isSaving ? 'Saving…' : saveLabel}</span>
      </button>
    </div>
  );
}
