'use client';

import { useAuth } from '@/hooks/auth/use-auth';
import { hasPermission } from '@/lib/auth/auth-permissions';

export function useIncidentPermissions() {
  const { user } = useAuth();

  return {
    canReadIncidents: hasPermission(user, 'incident:read'),
    canManageIncidents: hasPermission(user, 'incident:manage'),
    canInvestigateIncidents: hasPermission(user, 'incident:investigate'),
    canReadAlerts: hasPermission(user, 'monitoring:read'),
    canManageMonitoring: hasPermission(user, 'monitoring:manage'),
    canReadMaintenance: hasPermission(user, 'maintenance:read'),
    canManageMaintenance: hasPermission(user, 'maintenance:manage'),
    canExecuteMaintenance: hasPermission(user, 'maintenance:execute'),
    canVerifyMaintenance: hasPermission(user, 'maintenance:verify'),
    canReadAssetGraph: hasPermission(user, 'asset:read'),
    canManageAssetGraph: hasPermission(user, 'asset:manage'),
    canReadTickets: hasPermission(user, 'ticket:read'),
    canCreateTickets: hasPermission(user, 'ticket:create'),
    canReadScheduling: hasPermission(user, 'scheduling:read'),
    canManageScheduling: hasPermission(user, 'scheduling:manage'),
  };
}
