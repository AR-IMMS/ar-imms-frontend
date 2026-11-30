import type { IamRoleCode, IamUserStatus } from '@/types/iam';

export const ROLE_COLORS: Record<IamRoleCode, string> = {
  IT_ADMIN:
    'bg-purple/15 text-purple border-purple/30 light:bg-purple/70 light:text-destructive-foreground',
  OPERATOR:
    'bg-electric/15 text-cyan-ice border-electric/30 light:bg-electric/70 light:text-destructive-foreground',
  TECHNICIAN:
    'bg-cyan/10 text-cyan border-cyan/30 light:bg-cyan/60 light:text-destructive-foreground',
};

export const USER_STATUS_TONE_CLASSES: Record<IamUserStatus, string> = {
  ACTIVE: 'text-neon-green light:font-bold',
  INACTIVE: 'text-amber light:font-bold',
};

export function formatIamCode(code: string): string {
  return code
    .split(/[_:]/)
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ');
}
