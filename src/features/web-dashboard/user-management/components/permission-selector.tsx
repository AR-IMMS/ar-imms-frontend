'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { IamPermissionCatalogEntry, IamPermissionCode } from '@/types/iam';

type PermissionSelectorProps = {
  mode: 'edit' | 'view';
  catalog: IamPermissionCatalogEntry[];
  rolePermissions: readonly IamPermissionCode[];
  additionalPermissions: readonly IamPermissionCode[];
  effectivePermissions: readonly IamPermissionCode[];
  disabled?: boolean;
  onAdditionalPermissionsChange?: (_permissions: IamPermissionCode[]) => void;
};

export default function PermissionSelector({
  mode,
  catalog,
  rolePermissions,
  additionalPermissions,
  effectivePermissions,
  disabled = false,
  onAdditionalPermissionsChange,
}: PermissionSelectorProps) {
  const permissions = useMemo(() => {
    const catalogByCode = new Map(
      catalog.map((permission) => [permission.code, permission])
    );
    const knownCodes = new Set([
      ...catalogByCode.keys(),
      ...rolePermissions,
      ...additionalPermissions,
      ...effectivePermissions,
    ]);

    return [...knownCodes]
      .map(
        (code): IamPermissionCatalogEntry =>
          catalogByCode.get(code) ?? {
            code,
            capability: 'Permission description is unavailable.',
          }
      )
      .filter(
        (permission) =>
          mode === 'edit' ||
          rolePermissions.includes(permission.code) ||
          additionalPermissions.includes(permission.code) ||
          effectivePermissions.includes(permission.code)
      )
      .sort((left, right) => left.code.localeCompare(right.code));
  }, [
    additionalPermissions,
    catalog,
    effectivePermissions,
    mode,
    rolePermissions,
  ]);
  const groups = useMemo(() => {
    const grouped = new Map<string, IamPermissionCatalogEntry[]>();
    for (const permission of permissions) {
      const functionName = permission.code.split(':', 1)[0];
      const group = grouped.get(functionName) ?? [];
      group.push(permission);
      grouped.set(functionName, group);
    }

    return [...grouped.entries()];
  }, [permissions]);

  if (groups.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        {mode === 'view'
          ? 'This user has no effective permissions.'
          : 'No permissions are available.'}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {groups.map(([functionName, functionPermissions]) => (
        <PermissionFunctionGroup
          key={functionName}
          functionName={functionName}
          permissions={functionPermissions}
          mode={mode}
          rolePermissions={rolePermissions}
          additionalPermissions={additionalPermissions}
          effectivePermissions={effectivePermissions}
          disabled={disabled}
          onAdditionalPermissionsChange={onAdditionalPermissionsChange}
        />
      ))}
    </div>
  );
}

type PermissionFunctionGroupProps = Omit<PermissionSelectorProps, 'catalog'> & {
  functionName: string;
  permissions: IamPermissionCatalogEntry[];
};

function PermissionFunctionGroup({
  functionName,
  permissions,
  mode,
  rolePermissions,
  additionalPermissions,
  effectivePermissions,
  disabled = false,
  onAdditionalPermissionsChange,
}: PermissionFunctionGroupProps) {
  const editablePermissions = permissions.filter(
    (permission) => !rolePermissions.includes(permission.code)
  );
  const selectedCount = editablePermissions.filter((permission) =>
    additionalPermissions.includes(permission.code)
  ).length;
  const allEditableSelected =
    editablePermissions.length > 0 &&
    selectedCount === editablePermissions.length;
  const someEditableSelected =
    selectedCount > 0 && selectedCount < editablePermissions.length;

  function toggleFunctionPermissions(checked: boolean) {
    if (!onAdditionalPermissionsChange) {
      return;
    }

    const nextPermissions = new Set(additionalPermissions);
    for (const permission of editablePermissions) {
      if (checked) {
        nextPermissions.add(permission.code);
      } else {
        nextPermissions.delete(permission.code);
      }
    }
    onAdditionalPermissionsChange([...nextPermissions]);
  }

  function togglePermission(permissionCode: IamPermissionCode) {
    if (!onAdditionalPermissionsChange) {
      return;
    }

    const nextPermissions = new Set(additionalPermissions);
    if (nextPermissions.has(permissionCode)) {
      nextPermissions.delete(permissionCode);
    } else {
      nextPermissions.add(permissionCode);
    }
    onAdditionalPermissionsChange([...nextPermissions]);
  }

  return (
    <section className="overflow-hidden rounded-md border border-border">
      <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-1/50 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          {mode === 'edit' ? (
            <IndeterminateCheckbox
              checked={allEditableSelected}
              indeterminate={someEditableSelected}
              disabled={
                disabled ||
                editablePermissions.length === 0 ||
                !onAdditionalPermissionsChange
              }
              onChange={toggleFunctionPermissions}
              label={`Select all additional ${functionName} permissions`}
            />
          ) : null}
          <h4 className="label-mono truncate text-[10px] text-cyan-ice">
            {formatFunctionName(functionName)}
          </h4>
        </div>
        {/* <span className="shrink-0 font-mono text-[9px] text-muted-foreground">
          {mode === 'view'
            ? `${permissions.filter((permission) => effectivePermissions.includes(permission.code)).length} active`
            : null}
        </span> */}
      </div>

      <div className="divide-y divide-border/60">
        {permissions.map((permission) => {
          const isRolePermission = rolePermissions.includes(permission.code);
          const isAdditionalPermission = additionalPermissions.includes(
            permission.code
          );
          const isEffectivePermission =
            effectivePermissions.includes(permission.code) ||
            isRolePermission ||
            isAdditionalPermission;

          if (mode === 'view' && !isEffectivePermission) {
            return null;
          }

          return (
            <label
              key={permission.code}
              className="flex items-start gap-2.5 px-3 py-2 text-[11px] text-foreground"
            >
              {mode === 'edit' ? (
                <input
                  type="checkbox"
                  checked={isRolePermission || isAdditionalPermission}
                  disabled={
                    disabled ||
                    isRolePermission ||
                    !onAdditionalPermissionsChange
                  }
                  onChange={() => togglePermission(permission.code)}
                  className="mt-0.5"
                />
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-mono">
                    {getPermissionName(permission.code).replace(
                      /^./,
                      (character) => character.toUpperCase()
                    )}
                  </span>
                  {mode === 'view' && isAdditionalPermission ? (
                    <span className="rounded border border-border px-1.5 py-0.5 text-[9px] text-muted-foreground">
                      Additional
                    </span>
                  ) : mode === 'edit' && isRolePermission ? (
                    <span className="rounded border border-border px-1.5 py-0.5 text-[9px] text-muted-foreground">
                      Included with role
                    </span>
                  ) : null}
                </span>
                {mode === 'edit' ? (
                  <span className="mt-0.5 block text-muted-foreground">
                    {permission.capability}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}

type IndeterminateCheckboxProps = {
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  onChange: (_checked: boolean) => void;
  label: string;
};

function IndeterminateCheckbox({
  checked,
  indeterminate,
  disabled,
  onChange,
  label,
}: IndeterminateCheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <input
      ref={inputRef}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange(event.target.checked)}
      aria-label={label}
    />
  );
}

function formatFunctionName(functionName: string): string {
  return functionName
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getPermissionName(permissionCode: IamPermissionCode): string {
  const [, ...permissionParts] = permissionCode.split(':');
  return permissionParts.join(':') || permissionCode;
}
