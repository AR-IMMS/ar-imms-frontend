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
    <div className="space-y-3">
      <label
        htmlFor={roleId}
        className="title-display text-[10px] tracking-wider text-cyan-ice"
      >
        Assigned Role <span className="text-[#ff4d6d]">*</span>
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
        className={`h-10 w-full rounded-md border bg-background px-3 font-mono text-xs text-foreground outline-none ${
          errors.role
            ? 'border-critical'
            : 'border-border focus:border-cyan/50 focus:ring-1 focus:ring-cyan/20'
        }`}
      >
        <option value="">
          {isLoading ? 'Loading roles...' : 'Select a role'}
        </option>
        {roles.map((role) => (
          <option key={role.code} value={role.code}>
            {role.code.replace(/_/g, ' ')}
          </option>
        ))}
      </select>
      {/* {selectedRole ? (
        <p className="font-mono text-[10px] leading-relaxed text-muted-foreground">
          {roles.find((role) => role.code === selectedRole)?.description}
        </p>
      ) : null} */}
      {errors.role ? (
        <span className="text-[10px] text-[#ff4d6d]">{errors.role}</span>
      ) : null}
      {!isLoading && roles.length === 0 ? (
        <span className="text-[10px] text-muted-foreground">
          No roles are available.
        </span>
      ) : null}
    </div>
  );
}
