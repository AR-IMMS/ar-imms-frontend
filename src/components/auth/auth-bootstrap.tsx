'use client';

import { useEffect } from 'react';
import { restoreAuthSession } from '@/lib/auth/browser-session';
import { useCurrentUser } from '@/hooks/auth/use-auth-query';
import { useAuth } from '@/hooks/auth/use-auth';

export function AuthBootstrap() {
  const { hasHydrated, isAuthenticated, mustChangePassword } = useAuth();

  useEffect(() => {
    void restoreAuthSession();
  }, []);

  useCurrentUser(hasHydrated && isAuthenticated && !mustChangePassword);

  return null;
}
