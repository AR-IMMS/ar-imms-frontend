'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

type CopyableUserIdProps = {
  value: string;
  className?: string;
};

export default function CopyableUserId({
  value,
  className,
}: CopyableUserIdProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setCopied(false);
    }, 1200);

    return () => window.clearTimeout(timeout);
  }, [copied]);

  async function handleCopy(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();

    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={cn('flex min-w-0 items-center gap-2', className)}>
      <span
        translate="no"
        className="min-w-0 max-w-36 truncate font-mono text-xs tabular-nums text-muted-foreground"
        title={value}
      >
        {value}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-1 text-muted-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Copy ID ${value}`}
        title={copied ? 'Copied' : 'Copy ID'}
      >
        {copied ? (
          <Check className="size-3.5 text-neon-green" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
