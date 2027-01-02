import type { IamCurrentPrincipal, IamPermissionCode } from '@/types/iam';
import {
  hasPermission,
  isActivePrincipal,
  isAdminUser,
} from './auth-permissions';

type Principal = IamCurrentPrincipal | null | undefined;

export function ticketAccess(user: Principal) {
  const active = isActivePrincipal(user);
  const admin = isAdminUser(user);
  const read = active && hasPermission(user, 'ticket:read');
  const readOnly = read && admin;
  const writeAllowed = (code: IamPermissionCode) =>
    read && !admin && hasPermission(user, code);
  const create = writeAllowed('ticket:create');
  const manage = writeAllowed('ticket:manage');
  const canViewAllQueue =
    read &&
    (admin ||
      hasPermission(user, 'ticket:manage') ||
      hasPermission(user, 'ticket:create'));
  const viewArchived = read && (admin || hasPermission(user, 'ticket:manage'));

  return {
    read,
    readOnly,
    canViewAllQueue,
    viewArchived,
    create,
    manage,
    work: writeAllowed('ticket:work'),
    close: writeAllowed('ticket:close'),
    reopen: manage,
    assets: read && hasPermission(user, 'asset:read'),
    notifications: read && !admin,
  };
}

export function ticketHome(user: Principal) {
  const access = ticketAccess(user);
  return access.read
    ? access.canViewAllQueue
      ? '/tickets'
      : '/tickets/me'
    : null;
}
