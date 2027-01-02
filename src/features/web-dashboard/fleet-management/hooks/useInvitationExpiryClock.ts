'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  getNextInvitationExpiryDelayMs,
  type InvitationLike,
} from '../lib/fleet-invitation-utils';

export function useInvitationExpiryClock(
  invitations: readonly Pick<InvitationLike, 'status' | 'expires_at'>[]
): number {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const nextDelayMs = useMemo(
    () => getNextInvitationExpiryDelayMs(invitations, nowMs),
    [invitations, nowMs]
  );

  useEffect(() => {
    if (nextDelayMs === null) {
      return;
    }

    const timer = window.setTimeout(() => {
      setNowMs(Date.now());
    }, nextDelayMs);

    return () => window.clearTimeout(timer);
  }, [nextDelayMs]);

  return nowMs;
}
