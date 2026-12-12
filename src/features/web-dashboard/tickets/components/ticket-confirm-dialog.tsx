'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
export default function TicketConfirmDialog({
  title,
  pending,
  onClose,
  children,
  wide = false,
  drawer = false,
}: {
  title: string;
  pending: boolean;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (
        trigger instanceof HTMLElement &&
        trigger.isConnected &&
        document.activeElement === document.body
      ) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, []);
  function dismiss() {
    if (pending) return;
    // Close before unmounting so the browser can restore the trigger's focus.
    ref.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      className={
        'ticket-readable fixed overflow-y-auto border border-border bg-surface-1 text-foreground shadow-xl backdrop:bg-black/55 light:backdrop:bg-slate-900/35 ' +
        (drawer
          ? 'inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-lg border-l-border'
          : 'inset-0 m-auto max-h-[92dvh] w-[calc(100%-2rem)] rounded-lg ' +
            (wide ? 'max-w-6xl' : 'max-w-xl'))
      }
    >
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-4">
        <h2 id={titleId} className="title-display text-base">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close dialog"
          disabled={pending}
          onClick={dismiss}
          className="inline-grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
        >
          <X className="size-5" />
        </button>
      </header>
      {children}
    </dialog>
  );
}
