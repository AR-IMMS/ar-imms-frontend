import type {
  IamCurrentPrincipal,
  IamPermissionCode,
  IamRoleCode,
} from '@/types/iam';

const ROUTE_PERMISSION_REQUIREMENTS: readonly {
  path: string;
  permission: IamPermissionCode;
}[] = [
  { path: '/monitoring', permission: 'monitoring:read' },
  { path: '/tickets', permission: 'ticket:read' },
  { path: '/users', permission: 'user:read' },
  { path: '/assets', permission: 'asset:read' },
  { path: '/fleet', permission: 'fleet:read' },
];

export function hasPermission(
  user: IamCurrentPrincipal | null,
  permission: IamPermissionCode
): boolean {
  return user?.effective_permissions.includes(permission) ?? false;
}

export function hasAnyPermission(
  user: IamCurrentPrincipal | null,
  permissions: readonly IamPermissionCode[]
): boolean {
  return permissions.some((permission) => hasPermission(user, permission));
}

export function hasAllPermissions(
  user: IamCurrentPrincipal | null,
  permissions: readonly IamPermissionCode[]
): boolean {
  return permissions.every((permission) => hasPermission(user, permission));
}

export function hasRole(
  user: IamCurrentPrincipal | null,
  role: IamRoleCode
): boolean {
  return user?.role === role;
}

export function hasAnyRole(
  user: IamCurrentPrincipal | null,
  roles: readonly IamRoleCode[]
): boolean {
  return roles.some((role) => hasRole(user, role));
}

export function getRequiredRoutePermission(
  pathname: string
): IamPermissionCode | null {
  const requirement = ROUTE_PERMISSION_REQUIREMENTS.find(
    ({ path }) => pathname === path || pathname.startsWith(`${path}/`)
  );

  return requirement?.permission ?? null;
}

export function isAdminUser(user: IamCurrentPrincipal | null): boolean {
  return hasRole(user, 'IT_ADMIN');
}
