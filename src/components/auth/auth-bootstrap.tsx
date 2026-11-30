'use client';

import { useEffect } from 'react';
import { restoreBrowserSession } from '@/lib/auth/browser-session';
import { useCurrentUser } from '@/hooks/auth/use-auth-query';
import { useAuth } from '@/hooks/auth/use-auth';

export function AuthBootstrap() {
  const { hasHydrated, isAuthenticated, mustChangePassword } = useAuth();

  useEffect(() => {
    void restoreBrowserSession();
  }, []);

  useCurrentUser(hasHydrated && isAuthenticated && !mustChangePassword);

  return null;
}
