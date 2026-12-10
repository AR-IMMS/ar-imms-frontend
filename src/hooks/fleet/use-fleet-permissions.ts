'use client';

import { useAuth } from '@/hooks/auth/use-auth';
import { hasAnyPermission, hasPermission } from '@/lib/auth/auth-permissions';

export function useFleetPermissions() {
  const { user } = useAuth();
  const canReadFleet = hasAnyPermission(user, ['fleet:read', 'agent:manage']);
  const canManageEnrollment = hasAnyPermission(user, [
    'fleet:enrollment:write',
    'agent:manage',
  ]);
  const canWriteFleetConfig = hasPermission(user, 'fleet:config:write');
  const canExecuteRollout = hasPermission(user, 'fleet:rollout:execute');
  const canManagePolicies = hasPermission(user, 'fleet:policy:write');
  const canExecuteFleetOps = hasPermission(user, 'fleet:ops:execute');

  return {
    canReadFleet,
    canManageEnrollment,
    canWriteFleetConfig,
    canExecuteRollout,
    canManagePolicies,
    canExecuteFleetOps,
  };
}
