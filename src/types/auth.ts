export const AUTH_HEADERS = {
  SKIP_AUTH_INJECTION: 'X-Skip-Auth-Injection',
  SKIP_AUTH_REFRESH: 'X-Skip-Auth-Refresh',
} as const;

export type RoleCode =
  'IT_ADMINISTRATOR' | 'MAINTENANCE_TECHNICIAN' | 'SYSTEM_MONITORING_OPERATOR';

export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'LOCKED';

export type PermissionCode =
  | 'identity.users.manage'
  | 'audit.trail.read'
  | 'topology.nodes.manage'
  | 'topology.structure.manage'
  | 'markers.manage'
  | 'alert.rules.manage'
  | 'dashboard.read'
  | 'assets.health.read'
  | 'telemetry.history.read'
  | 'alerts.queue.read'
  | 'incidents.create'
  | 'tickets.dispatch'
  | 'ar.inspections.conduct'
  | 'ar.assets.identify'
  | 'ar.diagnostics.read'
  | 'ar.inspection-results.submit'
  | 'simulation.scenarios.run'
  | 'simulation.faults.inject';

export interface USER {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  jobTitle?: string;
  department?: string;
  avatarUrl?: string;
  roleCodes: RoleCode[];
  status: UserStatus;
  permissions?: PermissionCode[];
}

export interface UserProfileResponse extends USER {
  mustChangePassword: boolean;
  lastLoginAt: string;
  createdAt: string;
  updatedAt: string;
}
