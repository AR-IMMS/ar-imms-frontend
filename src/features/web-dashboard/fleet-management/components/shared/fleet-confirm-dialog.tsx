'use client';

import { useEffect, useId, useRef, useState } from 'react';

export type FleetConfirmTone = 'primary' | 'amber' | 'danger';

interface FleetConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: FleetConfirmTone;
  confirmPhrase?: string;
  confirmPhraseLabel?: string;
  errorMessage?: string;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const CONFIRM_BUTTON_CLASS: Record<FleetConfirmTone, string> = {
  primary: 'bg-primary text-primary-foreground hover:opacity-90',
  amber: 'bg-amber text-amber-foreground hover:opacity-90',
  danger: 'bg-destructive text-destructive-foreground hover:opacity-90',
};

export function FleetConfirmDialog({
  title,
  description,
  confirmLabel,
  tone = 'danger',
  confirmPhrase,
  confirmPhraseLabel,
  errorMessage,
  isPending,
  onCancel,
  onConfirm,
}: FleetConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const inputId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [typedPhrase, setTypedPhrase] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    dialog.showModal();
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  const phraseMismatch = Boolean(
    confirmPhrase && typedPhrase.trim() !== confirmPhrase.trim()
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={isPending}
      onCancel={(event) => {
        event.preventDefault();
        if (!isPending) {
          onCancel();
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isPending) {
          onCancel();
        }
      }}
      className="fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center bg-transparent p-4 backdrop:bg-black/55 light:backdrop:bg-slate-900/35"
    >
      <section className="w-full max-w-md space-y-4 rounded-lg border border-border bg-surface-1 p-6 shadow-xl">
        <div className="space-y-2">
          <h2
            id={titleId}
            className="text-base font-semibold tracking-tight text-foreground text-balance"
          >
            {title}
          </h2>
          <p
            id={descriptionId}
            className="text-xs leading-relaxed text-muted-foreground text-pretty"
          >
            {description}
          </p>
        </div>

        {confirmPhrase ? (
          <div className="space-y-1.5">
            <label
              htmlFor={inputId}
              className="block text-xs font-medium text-foreground"
            >
              {confirmPhraseLabel ??
                `Type "${confirmPhrase}" to confirm this action`}
            </label>
            <input
              id={inputId}
              type="text"
              value={typedPhrase}
              onChange={(event) => setTypedPhrase(event.target.value)}
              disabled={isPending}
              placeholder={confirmPhrase}
              className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        ) : null}

        {errorMessage ? (
          <p role="alert" className="text-xs text-critical">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            autoFocus={!confirmPhrase}
            onClick={onCancel}
            disabled={isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending || phraseMismatch}
            className={`inline-flex h-9 cursor-pointer items-center rounded-md px-4 text-xs font-semibold transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${CONFIRM_BUTTON_CLASS[tone]}`}
          >
            {isPending ? 'Working…' : confirmLabel}
          </button>
        </div>
      </section>
    </dialog>
  );
}
