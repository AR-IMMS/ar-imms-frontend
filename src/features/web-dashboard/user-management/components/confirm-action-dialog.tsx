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
      className="fixed inset-0 z-50 m-0 flex h-full w-full max-h-none max-w-none items-center justify-center bg-transparent p-4 backdrop:bg-background/70 backdrop:backdrop-blur-sm"
    >
      <section className="glass w-full max-w-md space-y-5 rounded-xl border border-amber/30 bg-surface-2 p-5 shadow-xl">
        <div className="space-y-2">
          <h2 id={titleId} className="title-display text-base text-foreground">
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

        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            disabled={isPending}
            className="rounded-md border border-border px-3 py-2 text-xs text-muted-foreground transition hover:bg-white/5 hover:text-foreground disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className={`rounded-md px-3 py-2 text-xs font-medium text-white transition disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-critical hover:bg-critical/90'
                : 'bg-neon-green text-background hover:bg-neon-green/90'
            }`}
          >
            {isPending ? 'Working...' : confirmLabel}
          </button>
        </div>
      </section>
    </dialog>
  );
}
