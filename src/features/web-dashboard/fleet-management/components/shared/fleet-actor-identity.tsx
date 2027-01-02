'use client';

import { User } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useAuth } from '@/hooks/auth/use-auth';
import { useIamUserByIdQuery } from '@/hooks/identity/use-identity-queries';
import { hasPermission } from '@/lib/auth/auth-permissions';
import { cn } from '@/lib/utils';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isFleetUuid(value: string): boolean {
  return UUID_PATTERN.test(value.trim());
}

function getCompactInitials(value?: string | null): string {
  const parts = (value ?? '')
    .trim()
    .split(/[\s\-_.]+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return '';
  }
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
}

export interface FleetActorIdentityProps {
  actorId?: string | null;
  layout?: 'inline' | 'stacked' | 'compact';
  className?: string;
}

/**
 * Resolves a user UUID via IAM user-by-id lookup and renders both the resolved
 * username and a copyable UUID, falling back cleanly for non-UUID actors.
 */
export function FleetActorIdentity({
  actorId,
  layout = 'inline',
  className,
}: FleetActorIdentityProps) {
  const trimmed = actorId?.trim() ?? '';
  const isUserUuid = trimmed.length > 0 && isFleetUuid(trimmed);
  const { user } = useAuth();
  const canReadUsers = hasPermission(user, 'user:read');
  const userQuery = useIamUserByIdQuery(trimmed, isUserUuid && canReadUsers);

  if (!trimmed) {
    return <span className="font-mono text-muted-foreground">—</span>;
  }

  if (layout === 'compact') {
    const resolvedUsername = isUserUuid ? userQuery.data?.username : trimmed;
    const displayName = isUserUuid ? userQuery.data?.display_name : null;
    const fallbackShort =
      isUserUuid && trimmed.length > 8 ? `…${trimmed.slice(-8)}` : trimmed;
    const label = resolvedUsername ?? fallbackShort;
    const initialSource = displayName ?? resolvedUsername ?? trimmed;
    const initials = getCompactInitials(initialSource);
    const identityText =
      displayName && displayName !== label
        ? `${displayName} (${label})`
        : label;
    const tooltip =
      isUserUuid && identityText !== trimmed
        ? `${identityText} · ${trimmed}`
        : identityText;

    return (
      <div
        className={cn('inline-flex min-w-0 items-center gap-2', className)}
        title={tooltip}
      >
        <span
          aria-hidden="true"
          className="flex size-6 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/10 font-mono text-[10px] font-semibold tracking-tight text-primary"
        >
          {initials ? initials : <User className="size-3 text-primary/80" />}
        </span>
        <span className="truncate font-mono text-xs font-medium text-foreground/90">
          {label}
        </span>
      </div>
    );
  }

  if (!isUserUuid) {
    return (
      <span className={cn('font-mono text-foreground', className)}>
        {trimmed}
      </span>
    );
  }

  const username = userQuery.data?.username;

  if (layout === 'stacked') {
    return (
      <div className={cn('min-w-0 space-y-0.5', className)}>
        {username ? (
          <div className="truncate font-medium text-foreground">{username}</div>
        ) : null}
        <CopyableUserId value={trimmed} size="xs" />
      </div>
    );
  }

  return (
    <div
      className={cn('flex flex-wrap items-center justify-end gap-2', className)}
    >
      {username ? (
        <>
          <span className="font-medium text-foreground">{username}</span>
          <span className="font-mono text-muted-foreground">/</span>
        </>
      ) : null}
      <CopyableUserId value={trimmed} />
    </div>
  );
}
