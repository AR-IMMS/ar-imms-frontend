'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/auth/use-auth';
import {
  canAccessRoutePath,
  hasAllPermissions,
  hasAnyPermission,
} from '@/lib/auth/auth-permissions';
import type { IamPermissionCode } from '@/types/iam';

type ProtectedRouteProps = {
  children: ReactNode;
  redirectTo?: string;
  requiredPermissions?: readonly IamPermissionCode[];
  requireAllPermissions?: boolean;
};

export function ProtectedRoute({
  children,
  redirectTo = '/login',
  requiredPermissions,
  requireAllPermissions = false,
}: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { hasHydrated, isAuthenticated, mustChangePassword, user } = useAuth();
  const isActiveUser = user?.status === 'ACTIVE';
  const hasRequiredRoutePermission = canAccessRoutePath(user, pathname);
  const hasRequiredPermissions =
    !requiredPermissions?.length ||
    (requireAllPermissions
      ? hasAllPermissions(user, requiredPermissions)
      : hasAnyPermission(user, requiredPermissions));
  const canAccessRoute =
    isActiveUser && hasRequiredRoutePermission && hasRequiredPermissions;

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    if (!isAuthenticated) {
      router.replace(redirectTo);
      return;
    }

    if (mustChangePassword) {
      router.replace('/change-password');
      return;
    }

    if (!canAccessRoute) {
      router.replace('/403');
    }
  }, [
    canAccessRoute,
    hasHydrated,
    isAuthenticated,
    mustChangePassword,
    router,
    redirectTo,
  ]);

  if (!hasHydrated || !isAuthenticated || mustChangePassword) {
    return null;
  }

  if (!canAccessRoute) {
    return null;
  }

  return children;
}
