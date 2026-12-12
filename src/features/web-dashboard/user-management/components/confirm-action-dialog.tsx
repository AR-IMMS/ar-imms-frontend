'use client';

import { useEffect, useId, useRef } from 'react';

type ConfirmActionDialogProps = {
  title: string;
  description: string;
  confirmLabel: string;
  variant?: 'danger' | 'positive';
  errorMessage?: string;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function ConfirmActionDialog({
  title,
  description,
  confirmLabel,
  variant = 'danger',
  errorMessage,
  isPending,
  onCancel,
  onConfirm,
}: ConfirmActionDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={isPending}
      onCancel={(event) => {
        event.preventDefault();
        if (!isPending) onCancel();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isPending) {
          onCancel();
        }
      }}
      className="fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center bg-transparent p-4 backdrop:bg-black/55 light:backdrop:bg-slate-900/35"
    >
      <section className="w-full max-w-md space-y-5 rounded-lg border border-border bg-surface-1 p-6 shadow-xl">
        <div className="space-y-2">
          <h2
            id={titleId}
            className="text-base font-semibold tracking-tight text-foreground"
          >
            {title}
          </h2>
          <p
            id={descriptionId}
            className="text-xs leading-relaxed text-muted-foreground"
          >
            {description}
          </p>
        </div>

        {errorMessage ? (
          <p role="alert" className="text-xs text-critical">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            disabled={isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className={`inline-flex h-9 cursor-pointer items-center rounded-md px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-destructive text-destructive-foreground hover:brightness-110'
                : 'bg-primary text-primary-foreground hover:brightness-110'
            }`}
          >
            {isPending ? 'Working…' : confirmLabel}
          </button>
        </div>
      </section>
    </dialog>
  );
}
