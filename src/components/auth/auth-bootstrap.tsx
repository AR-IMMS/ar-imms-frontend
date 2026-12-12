'use client';

import { useEffect } from 'react';
import { restoreAuthSession } from '@/lib/auth/browser-session';
import { useCurrentUser } from '@/hooks/auth/use-auth-query';
import { useAuth } from '@/hooks/auth/use-auth';
import { usePresenceHeartbeat } from '@/hooks/auth/use-presence-heartbeat';

export function AuthBootstrap() {
  const { hasHydrated, isAuthenticated, mustChangePassword } = useAuth();

  usePresenceHeartbeat();

  useEffect(() => {
    void restoreAuthSession();
  }, []);

  useCurrentUser(hasHydrated && isAuthenticated && !mustChangePassword);

  return null;
}
