'use client';

import { useState } from 'react';
import { KeyRound, ShieldCheck, UserMinus, UserPlus, X } from 'lucide-react';
import type { IamPermissionCode, IamRoleCode, IamUser } from '@/types/iam';
import {
  useReplaceUserPermissionsMutation,
  useResetUserPasswordMutation,
  useRevokeUserSessionsMutation,
  useUpdateUserRoleMutation,
  useUpdateUserStatusMutation,
} from '@/hooks/identity/use-identity-mutations';
import {
  useIamUserByIdQuery,
  usePermissionsQuery,
  useRolesQuery,
} from '@/hooks/identity/use-identity-queries';
import { ROLE_COLORS, USER_STATUS_TONE_CLASSES } from './lib/constant';
import { getIamErrorMessage } from './lib/api-error';
import Stat from '@/components/common/stat';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useAuth } from '@/hooks/auth/use-auth';
import { hasPermission } from '@/lib/auth/auth-permissions';

type UserDetailPanelProps = {
  user: IamUser;
  onClose: () => void;
};

type AccessDraft = {
  updatedAt: string;
  role: IamRoleCode;
  permissions: IamPermissionCode[];
};

export default function UserDetailPanel({
  user,
  onClose,
}: UserDetailPanelProps) {
  const { user: currentUser } = useAuth();
  const canManageUsers = hasPermission(currentUser, 'user:manage');
  const canGrantPermissions = hasPermission(currentUser, 'user:grant');
  const [accessDraft, setAccessDraft] = useState<AccessDraft | null>(null);
  const [acknowledgedRoleChange, setAcknowledgedRoleChange] =
    useState<IamRoleCode | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(
    null
  );
  const detailQuery = useIamUserByIdQuery(user.id);
  const rolesQuery = useRolesQuery();
  const permissionsQuery = usePermissionsQuery();
  const updateStatusMutation = useUpdateUserStatusMutation();
  const updateRoleMutation = useUpdateUserRoleMutation();
  const updatePermissionsMutation = useReplaceUserPermissionsMutation();
  const resetPasswordMutation = useResetUserPasswordMutation((password) => {
    setTemporaryPassword(password);
  });
  const revokeSessionsMutation = useRevokeUserSessionsMutation();

  const detailUser = detailQuery.data ?? user;
  const roles = rolesQuery.data ?? [];
  const permissionCatalog = permissionsQuery.data ?? [];
  const roleDefinition = roles.find((role) => role.code === detailUser.role);
  const roleBaseline = roleDefinition?.permissions ?? [];
  const roleAvailablePermissions = permissionCatalog.filter(
    (permission) => !roleBaseline.includes(permission.code)
  );
  const activeDraft =
    accessDraft?.updatedAt === detailUser.updated_at ? accessDraft : null;
  const selectedRole = activeDraft?.role ?? detailUser.role;
  const selectedPermissions =
    activeDraft?.permissions ?? detailUser.additional_permissions;
  const hasPermissionChanges =
    selectedPermissions.length !== detailUser.additional_permissions.length ||
    selectedPermissions.some(
      (permission) => !detailUser.additional_permissions.includes(permission)
    );

  function setDraft(draft: Pick<AccessDraft, 'role' | 'permissions'>) {
    setAccessDraft({ updatedAt: detailUser.updated_at, ...draft });
  }

  function handleStatusToggle() {
    updateStatusMutation.mutate({
      userId: detailUser.id,
      payload: {
        status: detailUser.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
      },
    });
  }

  function handleRoleUpdate() {
    if (selectedRole === detailUser.role) {
      return;
    }

    updateRoleMutation.mutate(
      {
        userId: detailUser.id,
        payload: { role: selectedRole },
      },
      {
        onSuccess: () => {
          setAccessDraft(null);
          setAcknowledgedRoleChange(null);
        },
        onError: () => {
          setAccessDraft(null);
          setAcknowledgedRoleChange(null);
        },
      }
    );
  }

  function handlePermissionsUpdate() {
    updatePermissionsMutation.mutate(
      {
        userId: detailUser.id,
        payload: { permissions: selectedPermissions },
      },
      {
        onSuccess: () => setAccessDraft(null),
        onError: () => setAccessDraft(null),
      }
    );
  }

  function handleRoleChange(role: IamRoleCode) {
    setDraft({ role, permissions: detailUser.additional_permissions });
    setAcknowledgedRoleChange(null);
  }

  function handlePermissionToggle(permission: IamPermissionCode) {
    const nextPermissions = selectedPermissions.includes(permission)
      ? selectedPermissions.filter((item) => item !== permission)
      : [...selectedPermissions, permission];

    setDraft({ role: selectedRole, permissions: nextPermissions });
  }

  const isMutating =
    updateStatusMutation.isPending ||
    updateRoleMutation.isPending ||
    updatePermissionsMutation.isPending ||
    resetPasswordMutation.isPending ||
    revokeSessionsMutation.isPending;
  const roleChangeNeedsConfirmation =
    selectedRole !== detailUser.role &&
    detailUser.additional_permissions.length > 0;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        aria-label="Close user details"
        disabled={isMutating}
        className="absolute inset-0 bg-background/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <section
        aria-label="User details"
        className="glass relative h-full w-full max-w-md overflow-y-auto border-l border-cyan/20 p-6"
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="label-mono text-[10px] text-cyan-ice light:text-primary light:font-bold">
              IAM USER PROFILE
            </div>
            <h2 className="title-display mt-1 text-lg text-foreground">
              {detailUser.display_name || detailUser.username}
            </h2>
            <div className="font-mono text-xs text-muted-foreground">
              {detailUser.email}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isMutating}
            className="rounded p-1 hover:bg-white/5"
          >
            <X className="size-4 text-muted-foreground" />
          </button>
        </div>

        {detailQuery.isError ? (
          <p role="alert" className="mt-4 text-xs text-critical">
            {getIamErrorMessage(
              detailQuery.error,
              'Unable to load the latest user details.'
            )}
          </p>
        ) : null}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Stat label="Username" value={detailUser.username} mono />
          <div className="panel p-3 light:bg-muted">
            <div className="label-mono text-[9px] text-muted-foreground">
              User ID
            </div>
            <CopyableUserId value={detailUser.id} className="mt-1" />
          </div>
          <Stat
            label="Status"
            value={detailUser.status}
            mono
            tone={USER_STATUS_TONE_CLASSES[detailUser.status]}
          />
          <Stat
            label="Must Change Password"
            value={detailUser.must_change_password ? 'YES' : 'NO'}
            mono
            tone={
              detailUser.must_change_password
                ? 'text-amber light:font-bold'
                : 'text-neon-green light:font-bold'
            }
          />
          <Stat
            label="Created"
            value={new Date(detailUser.created_at).toLocaleDateString()}
            mono
          />
          <Stat
            label="Updated"
            value={new Date(detailUser.updated_at).toLocaleDateString()}
            mono
          />
        </div>

        <section className="mt-6 space-y-3" aria-labelledby="role-heading">
          <div
            className="label-mono text-[10px] text-muted-foreground"
            id="role-heading"
          >
            Role Assignment
          </div>
          {roleDefinition ? (
            <div
              className={`inline-flex items-center gap-2 rounded border px-2.5 py-2 ${ROLE_COLORS[detailUser.role]}`}
            >
              <ShieldCheck className="size-3.5" />
              <span className="label-mono text-[10px]">
                {detailUser.role.replace(/_/g, ' ')}
              </span>
            </div>
          ) : null}
          {rolesQuery.isError ? (
            <p role="alert" className="text-xs text-critical">
              {getIamErrorMessage(
                rolesQuery.error,
                'Unable to load the role catalog.'
              )}
            </p>
          ) : null}
          {canGrantPermissions ? (
            <select
              value={selectedRole}
              disabled={rolesQuery.isLoading || isMutating}
              onChange={(event) => {
                const nextRole = roles.find(
                  (role) => role.code === event.target.value
                );
                if (nextRole) {
                  handleRoleChange(nextRole.code);
                }
              }}
              className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground"
            >
              {roles.map((role) => (
                <option key={role.code} value={role.code}>
                  {role.code.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          ) : null}
          {canGrantPermissions && selectedRole !== detailUser.role ? (
            <div className="space-y-2 rounded-md border border-amber/30 bg-amber/5 p-3">
              <p className="text-[11px] text-amber">
                Changing a role clears all additional permissions.
              </p>
              {roleChangeNeedsConfirmation ? (
                <label className="flex items-start gap-2 text-[11px] text-foreground">
                  <input
                    type="checkbox"
                    checked={acknowledgedRoleChange === selectedRole}
                    onChange={(event) =>
                      setAcknowledgedRoleChange(
                        event.target.checked ? selectedRole : null
                      )
                    }
                  />
                  I understand the additional permissions will be cleared.
                </label>
              ) : null}
              <button
                type="button"
                onClick={handleRoleUpdate}
                disabled={
                  isMutating ||
                  (roleChangeNeedsConfirmation &&
                    acknowledgedRoleChange !== selectedRole)
                }
                className="rounded border border-border px-3 py-1.5 text-[10px] disabled:opacity-50"
              >
                Save role
              </button>
            </div>
          ) : null}
          {canGrantPermissions && updateRoleMutation.isError ? (
            <p role="alert" className="text-xs text-critical">
              {getIamErrorMessage(
                updateRoleMutation.error,
                'Unable to update this user role.'
              )}
            </p>
          ) : null}
        </section>

        <section
          className="mt-6 space-y-3"
          aria-labelledby="permissions-heading"
        >
          <div className="flex items-center justify-between">
            <div
              className="label-mono text-[10px] text-muted-foreground"
              id="permissions-heading"
            >
              Additional Permissions
            </div>
            <span className="font-mono text-[10px] text-muted-foreground">
              {selectedPermissions.length} selected
            </span>
          </div>
          {!canGrantPermissions ? (
            <div className="space-y-2">
              {detailUser.additional_permissions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No additional permissions.
                </p>
              ) : (
                detailUser.additional_permissions.map((permissionCode) => {
                  const permission = permissionCatalog.find(
                    (entry) => entry.code === permissionCode
                  );
                  return (
                    <div
                      key={permissionCode}
                      className="rounded border border-border px-3 py-2"
                    >
                      <div className="font-mono text-[11px]">
                        {permissionCode}
                      </div>
                      {permission ? (
                        <div className="text-[11px] text-muted-foreground">
                          {permission.capability}
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          ) : permissionsQuery.isLoading ? (
            <p className="text-xs text-muted-foreground">
              Loading permission catalog...
            </p>
          ) : (
            <div className="max-h-56 space-y-2 overflow-y-auto rounded-md border border-border p-3">
              {roleAvailablePermissions.map((permission) => (
                <label
                  key={permission.code}
                  className="flex items-start gap-2 text-[11px] text-foreground"
                >
                  <input
                    type="checkbox"
                    checked={selectedPermissions.includes(permission.code)}
                    disabled={
                      isMutating ||
                      selectedRole !== detailUser.role ||
                      permissionsQuery.isError
                    }
                    onChange={() => handlePermissionToggle(permission.code)}
                  />
                  <span>
                    <span className="font-mono">{permission.code}</span>
                    <span className="block text-muted-foreground">
                      {permission.capability}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          )}
          {permissionsQuery.isError ? (
            <p role="alert" className="text-xs text-critical">
              {getIamErrorMessage(
                permissionsQuery.error,
                'Unable to load the permission catalog.'
              )}
            </p>
          ) : null}
          {canGrantPermissions &&
          selectedRole === detailUser.role &&
          hasPermissionChanges ? (
            <button
              type="button"
              onClick={handlePermissionsUpdate}
              disabled={isMutating || permissionsQuery.isError}
              className="rounded border border-border px-3 py-1.5 text-[10px] disabled:opacity-50"
            >
              Save permissions
            </button>
          ) : null}
          {canGrantPermissions && updatePermissionsMutation.isError ? (
            <p role="alert" className="text-xs text-critical">
              {getIamErrorMessage(
                updatePermissionsMutation.error,
                'Unable to update additional permissions.'
              )}
            </p>
          ) : null}
        </section>

        {canManageUsers ? (
          <section
            className="panel mt-6 space-y-2 p-4"
            aria-label="Quick actions"
          >
            <div className="label-mono text-[10px] text-cyan-ice">
              Account Actions
            </div>
            <button
              type="button"
              onClick={handleStatusToggle}
              disabled={isMutating}
              className="inline-flex w-full items-center gap-2 rounded-md border border-border bg-surface-1 px-3 py-2 text-left text-xs disabled:opacity-50"
            >
              {detailUser.status === 'ACTIVE' ? (
                <UserMinus className="size-3.5 text-amber" />
              ) : (
                <UserPlus className="size-3.5 text-neon-green" />
              )}
              {detailUser.status === 'ACTIVE'
                ? 'Deactivate user'
                : 'Activate user'}
            </button>
            {updateStatusMutation.isError ? (
              <p role="alert" className="text-xs text-critical">
                {getIamErrorMessage(
                  updateStatusMutation.error,
                  'Unable to update this user status.'
                )}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    'Reset this user password? Active sessions will be revoked.'
                  )
                ) {
                  setTemporaryPassword(null);
                  resetPasswordMutation.mutate({ userId: detailUser.id });
                }
              }}
              disabled={isMutating}
              className="inline-flex w-full items-center gap-2 rounded-md border border-border bg-surface-1 px-3 py-2 text-left text-xs disabled:opacity-50"
            >
              <KeyRound className="size-3.5 text-amber" />
              Reset password
            </button>
            {resetPasswordMutation.isError ? (
              <p role="alert" className="text-xs text-critical">
                {getIamErrorMessage(
                  resetPasswordMutation.error,
                  'Unable to reset this user password.'
                )}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm('Revoke all active sessions for this user?')
                ) {
                  revokeSessionsMutation.mutate({ userId: detailUser.id });
                }
              }}
              disabled={isMutating}
              className="w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-left text-xs disabled:opacity-50"
            >
              Revoke all sessions
            </button>
            {revokeSessionsMutation.isError ? (
              <p role="alert" className="text-xs text-critical">
                {getIamErrorMessage(
                  revokeSessionsMutation.error,
                  'Unable to revoke this user sessions.'
                )}
              </p>
            ) : null}
            {revokeSessionsMutation.isSuccess ? (
              <p role="status" className="text-xs text-neon-green">
                Revoked {revokeSessionsMutation.data.revoked_count} session(s).
              </p>
            ) : null}
          </section>
        ) : null}

        {temporaryPassword !== null ? (
          <section
            className="mt-4 rounded-md border border-amber/40 bg-amber/5 p-4"
            aria-label="One-time temporary password"
          >
            <div className="label-mono text-[10px] text-amber">
              Temporary password — show once
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Share this securely with the user. It will not be available after
              this panel closes.
            </p>
            <input
              aria-label="Temporary password"
              readOnly
              value={temporaryPassword}
              onFocus={(event) => event.currentTarget.select()}
              className="mt-3 w-full select-all rounded border border-border bg-background px-3 py-2 font-mono text-sm text-foreground"
            />
            <button
              type="button"
              onClick={() => setTemporaryPassword(null)}
              className="mt-3 rounded border border-border px-3 py-1.5 text-[10px]"
            >
              Clear credential
            </button>
          </section>
        ) : null}
      </section>
    </div>
  );
}
