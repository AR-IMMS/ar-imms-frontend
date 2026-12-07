'use client';

import { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalLayoutProps {
  onClose: () => void;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  isPending?: boolean;
  maxWidth?: string; // defaults to "max-w-4xl"
}

export default function ModalLayout({
  onClose,
  eyebrow: _eyebrow,
  title,
  children,
  isPending = false,
  maxWidth = 'max-w-4xl',
}: ModalLayoutProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overscroll-contain"
    >
      <div
        className="absolute inset-0 bg-black/55 light:bg-slate-900/35"
        onClick={isPending ? undefined : onClose}
        aria-hidden="true"
      />

      <div
        className={`relative flex h-auto max-h-[90vh] w-full ${maxWidth} flex-col overflow-hidden rounded-lg border border-border bg-surface-1 shadow-xl`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 className="min-w-0 truncate text-base font-semibold text-foreground text-balance">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            disabled={isPending}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
