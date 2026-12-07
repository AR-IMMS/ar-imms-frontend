'use client';

import type { IamRoleCatalogEntry, IamRoleCode } from '@/types/iam';

interface FormErrors {
  role?: string;
}

interface RoleSelectorProps {
  idPrefix: string;
  roles: IamRoleCatalogEntry[];
  selectedRole: IamRoleCode | '';
  onRoleChange: (_role: IamRoleCode | '') => void;
  errors: FormErrors;
  isPending: boolean;
  isLoading: boolean;
  isDisabled?: boolean;
  onBlur: () => void;
}

export default function RoleSelector({
  idPrefix,
  roles,
  selectedRole,
  onRoleChange,
  errors,
  isPending,
  isLoading,
  isDisabled = false,
  onBlur,
}: RoleSelectorProps) {
  const roleId = `${idPrefix}-role`;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={roleId}
        className="block font-mono text-xs font-semibold uppercase tracking-wider text-foreground"
      >
        Assigned role <span className="text-critical">*</span>
      </label>
      <select
        id={roleId}
        value={selectedRole}
        disabled={isPending || isLoading || isDisabled}
        onBlur={onBlur}
        onChange={(event) => {
          const role = roles.find(
            (roleOption) => roleOption.code === event.target.value
          );
          onRoleChange(role?.code ?? '');
        }}
        className={`h-10 w-full rounded-md border bg-background px-3 font-mono text-xs text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 ${
          errors.role ? 'border-critical' : 'border-border'
        }`}
      >
        <option value="">
          {isLoading ? 'Loading roles…' : 'Select a role'}
        </option>
        {roles.map((role) => (
          <option key={role.code} value={role.code}>
            {role.code.replace(/_/g, ' ')}
          </option>
        ))}
      </select>
      {errors.role ? (
        <span className="block text-xs text-critical">{errors.role}</span>
      ) : null}
      {!isLoading && roles.length === 0 ? (
        <span className="block text-xs text-muted-foreground">
          No roles are available.
        </span>
      ) : null}
    </div>
  );
}
