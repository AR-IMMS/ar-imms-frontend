import type {
  IamCurrentPrincipal,
  IamPermissionCode,
  IamRoleCode,
} from '@/types/iam';

const ROUTE_PERMISSION_REQUIREMENTS: readonly {
  path: string;
  permissions: readonly IamPermissionCode[];
}[] = [
  { path: '/monitoring', permissions: ['monitoring:read'] },
  { path: '/tickets', permissions: ['ticket:read'] },
  { path: '/users', permissions: ['user:read'] },
  { path: '/assets', permissions: ['asset:read'] },
  { path: '/fleet', permissions: ['fleet:read', 'agent:manage'] },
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

  return requirement?.permissions[0] ?? null;
}

export function getRequiredRoutePermissions(
  pathname: string
): readonly IamPermissionCode[] | null {
  const requirement = ROUTE_PERMISSION_REQUIREMENTS.find(
    ({ path }) => pathname === path || pathname.startsWith(`${path}/`)
  );

  return requirement?.permissions ?? null;
}

export function canAccessRoutePath(
  user: IamCurrentPrincipal | null,
  pathname: string
): boolean {
  const permissions = getRequiredRoutePermissions(pathname);
  return !permissions || hasAnyPermission(user, permissions);
}

export function isAdminUser(user: IamCurrentPrincipal | null): boolean {
  return hasRole(user, 'IT_ADMIN');
}
