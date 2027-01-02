'use client';

import { useAuth } from '@/hooks/auth/use-auth';
import { hasPermission, isAdminUser } from '@/lib/auth/auth-permissions';

export function useAssetPermissions() {
  const { user } = useAuth();
  const canReadAssets = hasPermission(user, 'asset:read');
  const canManageAssets =
    canReadAssets && hasPermission(user, 'asset:manage') && isAdminUser(user);
  const canManageMaintenanceState =
    canReadAssets && hasPermission(user, 'maintenance:manage');

  return { canReadAssets, canManageAssets, canManageMaintenanceState };
}
