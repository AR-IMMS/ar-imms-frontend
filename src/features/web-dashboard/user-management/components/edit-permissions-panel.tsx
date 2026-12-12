'use client';

import type { IamPermissionCatalogEntry, IamPermissionCode } from '@/types/iam';
import PermissionSelector from './permission-selector';

type EditPermissionsPanelProps = {
  catalog: IamPermissionCatalogEntry[];
  roleBaseline: IamPermissionCode[];
  additionalPermissions: IamPermissionCode[];
  effectivePermissions: IamPermissionCode[];
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  disabled: boolean;
  onAdditionalPermissionsChange: (_permissions: IamPermissionCode[]) => void;
};

export default function EditPermissionsPanel({
  catalog,
  roleBaseline,
  additionalPermissions,
  effectivePermissions,
  isLoading,
  isError,
  errorMessage,
  disabled,
  onAdditionalPermissionsChange,
}: EditPermissionsPanelProps) {
  return (
    <section className="space-y-3" aria-label="User permissions by function">
      <div>
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
          Permissions
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Role permissions are fixed. Additional permissions can be changed
          individually or by function.
        </p>
      </div>
      {isError ? (
        <p role="alert" className="text-xs text-critical">
          {errorMessage}
        </p>
      ) : null}
      {isLoading ? (
        <p className="text-xs text-muted-foreground">
          Loading permission catalog…
        </p>
      ) : (
        <div className="custom-scrollbar max-h-[55vh] overflow-y-auto pr-1">
          <PermissionSelector
            mode="edit"
            catalog={catalog}
            rolePermissions={roleBaseline}
            additionalPermissions={additionalPermissions}
            effectivePermissions={effectivePermissions}
            disabled={disabled}
            onAdditionalPermissionsChange={onAdditionalPermissionsChange}
          />
        </div>
      )}
    </section>
  );
}
