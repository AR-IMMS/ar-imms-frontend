import type { IamCurrentPrincipal, IamPermissionCode } from '@/types/iam';
import {
  hasPermission,
  isActivePrincipal,
  isAdminUser,
} from './auth-permissions';

type Principal = IamCurrentPrincipal | null | undefined;

export function ticketAccess(user: Principal) {
  const active = isActivePrincipal(user);
  const allowed = (code: IamPermissionCode) =>
    active && !isAdminUser(user) && hasPermission(user, code);
  const read = allowed('ticket:read');
  const create = read && allowed('ticket:create');
  const manage = read && allowed('ticket:manage');
  const canViewAllQueue = manage || create;

  return {
    read,
    canViewAllQueue,
    create,
    manage,
    work: read && allowed('ticket:work'),
    close: read && allowed('ticket:close'),
    reopen: manage,
    assets: read && allowed('asset:read'),
    notifications: read,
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
