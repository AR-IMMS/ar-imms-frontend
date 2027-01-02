'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import CopyableUserId from '@/components/common/copyable-user-id';

export interface SpecRowProps {
  label: string;
  value?: ReactNode;
  copyable?: boolean;
  fallback?: string;
  wrap?: boolean;
  mono?: boolean;
  className?: string;
}

export function SpecRow({
  label,
  value,
  copyable = false,
  fallback = 'N/A',
  wrap = false,
  mono = false,
  className,
}: SpecRowProps) {
  const isEmpty = value === null || value === undefined || value === '';
  const isCopyableString =
    copyable && typeof value === 'string' && value.length > 0;
  const useTopAlign = !isEmpty && !isCopyableString && wrap;

  return (
    <div
      className={cn(
        'flex justify-between gap-4 px-3.5 py-2.5 text-xs',
        useTopAlign ? 'items-start' : 'items-center',
        className
      )}
    >
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      {isEmpty ? (
        <dd className="min-w-0 text-right font-mono text-muted-foreground">
          {fallback}
        </dd>
      ) : isCopyableString ? (
        <dd className="min-w-0">
          <CopyableUserId value={value} />
        </dd>
      ) : (
        <dd
          title={typeof value === 'string' ? value : undefined}
          className={cn(
            'min-w-0 text-right font-medium tabular-nums text-foreground',
            mono && 'font-mono',
            wrap ? 'wrap-break-word' : 'truncate'
          )}
        >
          {value}
        </dd>
      )}
    </div>
  );
}
