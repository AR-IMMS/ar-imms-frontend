'use client';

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

export interface FleetActorIdentityProps {
  actorId?: string | null;
  layout?: 'inline' | 'stacked';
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
