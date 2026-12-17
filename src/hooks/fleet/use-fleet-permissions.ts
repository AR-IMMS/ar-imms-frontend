'use client';

import { useAuth } from '@/hooks/auth/use-auth';
import { hasPermission } from '@/lib/auth/auth-permissions';

export function useFleetPermissions() {
  const { user } = useAuth();
  const canReadFleet = hasPermission(user, 'fleet:read');
  const canManageEnrollment = hasPermission(user, 'fleet:rollout:execute');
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
