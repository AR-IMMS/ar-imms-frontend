import type { IamCurrentPrincipal, IamPermissionCode } from '@/types/iam';

type Principal = IamCurrentPrincipal | null | undefined;

export function ticketAccess(user: Principal) {
  const active = user?.status === 'ACTIVE' && !user.must_change_password;
  const operator = active && user.role === 'OPERATOR';
  const technician = active && user.role === 'TECHNICIAN';
  const allowed = (code: IamPermissionCode) =>
    user?.effective_permissions.includes(code) ?? false;
  const read = (operator || technician) && allowed('ticket:read');
  return {
    read,
    operator,
    technician,
    create: read && operator && allowed('ticket:create'),
    manage: read && operator && allowed('ticket:manage'),
    work: read && allowed('ticket:work'),
    close: read && allowed('ticket:close'),
    reopen: read && allowed('ticket:manage'),
    assets: read && allowed('asset:read'),
  };
}
export function ticketHome(user: Principal) {
  const access = ticketAccess(user);
  return access.read ? (access.operator ? '/tickets' : '/tickets/me') : null;
}
