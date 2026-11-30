'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/auth/use-auth';
import {
  hasAllPermissions,
  hasAnyPermission,
  hasAnyRole,
} from '@/lib/auth/auth-permissions';
import type { IamPermissionCode, IamRoleCode } from '@/types/iam';

type ProtectedRouteProps = {
  children: ReactNode;
  redirectTo?: string;
  requiredRoles?: readonly IamRoleCode[];
  requiredPermissions?: readonly IamPermissionCode[];
  requireAllPermissions?: boolean;
};

export function ProtectedRoute({
  children,
  redirectTo = '/login',
  requiredRoles,
  requiredPermissions,
  requireAllPermissions = false,
}: ProtectedRouteProps) {
  const router = useRouter();
  const { hasHydrated, isAuthenticated, mustChangePassword, user } = useAuth();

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

    if (
      requiredRoles &&
      requiredRoles.length > 0 &&
      !hasAnyRole(user, requiredRoles)
    ) {
      router.replace('/403');
      return;
    }

    if (requiredPermissions && requiredPermissions.length > 0) {
      const allowed = requireAllPermissions
        ? hasAllPermissions(user, requiredPermissions)
        : hasAnyPermission(user, requiredPermissions);

      if (!allowed) {
        router.replace('/403');
      }
    }
  }, [
    hasHydrated,
    isAuthenticated,
    mustChangePassword,
    redirectTo,
    requiredPermissions,
    requiredRoles,
    requireAllPermissions,
    router,
    user,
  ]);

  if (!hasHydrated || !isAuthenticated || mustChangePassword) {
    return null;
  }

  if (
    requiredRoles &&
    requiredRoles.length > 0 &&
    !hasAnyRole(user, requiredRoles)
  ) {
    return null;
  }

  if (requiredPermissions && requiredPermissions.length > 0) {
    const allowed = requireAllPermissions
      ? hasAllPermissions(user, requiredPermissions)
      : hasAnyPermission(user, requiredPermissions);

    if (!allowed) {
      return null;
    }
  }

  return children;
}
