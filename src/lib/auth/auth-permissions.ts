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
  { path: '/incidents/alerts', permissions: ['monitoring:read'] },
  { path: '/incidents/graph', permissions: ['asset:read'] },
  { path: '/incidents', permissions: ['incident:read'] },
  { path: '/maintenance', permissions: ['maintenance:read'] },
  { path: '/tickets', permissions: ['ticket:read'] },
  { path: '/users', permissions: ['user:read'] },
  { path: '/assets', permissions: ['asset:read'] },
  { path: '/fleet', permissions: ['fleet:read', 'agent:manage'] },
];

export function isActivePrincipal(
  user: IamCurrentPrincipal | null | undefined
): boolean {
  return Boolean(
    user && user.status === 'ACTIVE' && !user.must_change_password
  );
}

export function hasPermission(
  user: IamCurrentPrincipal | null | undefined,
  permission: IamPermissionCode
): boolean {
  return user?.effective_permissions.includes(permission) ?? false;
}

export function hasAnyPermission(
  user: IamCurrentPrincipal | null | undefined,
  permissions: readonly IamPermissionCode[]
): boolean {
  return permissions.some((permission) => hasPermission(user, permission));
}

export function hasAllPermissions(
  user: IamCurrentPrincipal | null | undefined,
  permissions: readonly IamPermissionCode[]
): boolean {
  return permissions.every((permission) => hasPermission(user, permission));
}

export function hasRole(
  user: IamCurrentPrincipal | null | undefined,
  role: IamRoleCode
): boolean {
  return user?.role === role;
}

export function hasAnyRole(
  user: IamCurrentPrincipal | null | undefined,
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

function isTicketPath(pathname: string): boolean {
  return pathname === '/tickets' || pathname.startsWith('/tickets/');
}

export function canAccessRoutePath(
  user: IamCurrentPrincipal | null | undefined,
  pathname: string
): boolean {
  if (!user || user.status !== 'ACTIVE') {
    return false;
  }
  // Temporary rule: IT_ADMIN has no Ticket workspace access and redirects to /403
  if (isTicketPath(pathname) && isAdminUser(user)) {
    return false;
  }
  const permissions = getRequiredRoutePermissions(pathname);
  return !permissions || hasAnyPermission(user, permissions);
}

export function canAccessTicketNotifications(
  user: IamCurrentPrincipal | null | undefined
): boolean {
  return (
    isActivePrincipal(user) &&
    !isAdminUser(user) &&
    hasPermission(user, 'ticket:read')
  );
}

export function getDefaultHomePath(
  user: IamCurrentPrincipal | null | undefined
): string {
  if (!user) return '/login';
  if (user.must_change_password) return '/change-password';
  if (user.status !== 'ACTIVE') return '/403';

  if (hasPermission(user, 'user:read')) return '/users';
  if (hasPermission(user, 'asset:read')) return '/assets';
  if (hasPermission(user, 'monitoring:read')) return '/monitoring';
  if (hasPermission(user, 'incident:read')) return '/incidents';
  if (hasPermission(user, 'maintenance:read')) return '/maintenance';
  if (!isAdminUser(user) && hasPermission(user, 'ticket:read')) {
    return hasAnyPermission(user, ['ticket:manage', 'ticket:create'])
      ? '/tickets'
      : '/tickets/me';
  }
  if (hasAnyPermission(user, ['fleet:read', 'agent:manage'])) return '/fleet';
  return '/';
}

export function isAdminUser(
  user: IamCurrentPrincipal | null | undefined
): boolean {
  return hasRole(user, 'IT_ADMIN');
}
