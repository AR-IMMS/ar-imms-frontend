'use client';

import { useState } from 'react';
import {
  CircleOff,
  KeyRound,
  Mail,
  Pencil,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { IamUser } from '@/types/iam';
import {
  PasswordResetEmailError,
  useResetUserPasswordMutation,
  useResendUserSetupEmailMutation,
  useRevokeUserSessionsMutation,
  useDeleteUserMutation,
  useUpdateUserStatusMutation,
} from '@/hooks/identity/use-identity-mutations';
import {
  useIamUserByIdQuery,
  usePermissionsQuery,
  useRolesQuery,
} from '@/hooks/identity/use-identity-queries';
import { ROLE_COLORS, USER_STATUS_TONE_CLASSES } from './lib/constant';
import {
  getDeleteUserErrorMessage,
  getIamErrorMessage,
  getResendSetupEmailErrorMessage,
} from './lib/api-error';
import Stat from '@/components/common/stat';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useAuth } from '@/hooks/auth/use-auth';
import { hasPermission } from '@/lib/auth/auth-permissions';
import PermissionSelector from './components/permission-selector';
import ConfirmActionDialog from './components/confirm-action-dialog';
import AddUserModal from './add-user-modal';

type ConfirmedUserAction =
  | 'status'
  | 'reset-password'
  | 'revoke-sessions'
  | 'resend-setup-email'
  | 'delete-user';

type UserDetailPanelProps = {
  user: IamUser;
  onClose: () => void;
};

export default function UserDetailPanel({
  user,
  onClose,
}: UserDetailPanelProps) {
  const { user: currentUser } = useAuth();
  const canManageUsers = hasPermission(currentUser, 'user:manage');
  const canEditAccess = hasPermission(currentUser, 'user:grant');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<ConfirmedUserAction | null>(
    null
  );
  const detailQuery = useIamUserByIdQuery(user.id);
  const rolesQuery = useRolesQuery();
  const permissionsQuery = usePermissionsQuery();
  const updateStatusMutation = useUpdateUserStatusMutation();
  const resetPasswordMutation = useResetUserPasswordMutation();
  const revokeSessionsMutation = useRevokeUserSessionsMutation();
  const resendSetupEmailMutation = useResendUserSetupEmailMutation();
  const deleteUserMutation = useDeleteUserMutation();

  const detailUser = detailQuery.data ?? user;
  const isCurrentUser = currentUser?.user_id === detailUser.id;
  const roles = rolesQuery.data ?? [];
  const permissionCatalog = permissionsQuery.data ?? [];
  const roleDefinition = roles.find((role) => role.code === detailUser.role);
  const rolePermissions = roleDefinition?.permissions ?? [];
  const isMutating =
    updateStatusMutation.isPending ||
    resetPasswordMutation.isPending ||
    revokeSessionsMutation.isPending ||
    resendSetupEmailMutation.isPending ||
    deleteUserMutation.isPending;

  function openConfirmation(action: ConfirmedUserAction) {
    if (action === 'status') updateStatusMutation.reset();
    if (action === 'reset-password') resetPasswordMutation.reset();
    if (action === 'revoke-sessions') revokeSessionsMutation.reset();
    if (action === 'resend-setup-email') resendSetupEmailMutation.reset();
    if (action === 'delete-user') deleteUserMutation.reset();
    setConfirmation(action);
  }

  function handleConfirmAction() {
    if (confirmation === 'status') {
      const nextStatus = detailUser.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      updateStatusMutation.mutate(
        {
          userId: detailUser.id,
          payload: { status: nextStatus },
        },
        {
          onSuccess: () => {
            toast.success(
              `User ${nextStatus === 'ACTIVE' ? 'activated' : 'deactivated'} successfully.`
            );
            setConfirmation(null);
          },
        }
      );
      return;
    }

    if (confirmation === 'reset-password') {
      resetPasswordMutation.mutate(
        { userId: detailUser.id },
        {
          onSuccess: () => {
            toast.success(
              'Password reset and account setup email queued. Delivery is not guaranteed.'
            );
            setConfirmation(null);
          },
        }
      );
      return;
    }

    if (confirmation === 'revoke-sessions') {
      revokeSessionsMutation.mutate(
        { userId: detailUser.id },
        {
          onSuccess: (result) => {
            toast.success(`Revoked ${result.revoked_count} active session(s).`);
            setConfirmation(null);
          },
        }
      );
      return;
    }

    if (confirmation === 'resend-setup-email') {
      resendSetupEmailMutation.mutate(
        { userId: detailUser.id },
        {
          onSuccess: () => {
            toast.success(
              'Account setup email queued. Delivery is not guaranteed.'
            );
            setConfirmation(null);
          },
        }
      );
      return;
    }

    if (confirmation === 'delete-user') {
      deleteUserMutation.mutate(
        { userId: detailUser.id },
        {
          onSuccess: () => {
            toast.success('User permanently deleted.');
            setConfirmation(null);
            onClose();
          },
        }
      );
    }
  }

  const statusConfirmationVariant: 'danger' | 'positive' =
    detailUser.status === 'ACTIVE' ? 'danger' : 'positive';
  const confirmationDetails =
    confirmation === 'status'
      ? {
          title: `${detailUser.status === 'ACTIVE' ? 'Deactivate' : 'Activate'} user?`,
          description:
            detailUser.status === 'ACTIVE'
              ? 'The user will no longer be able to sign in until their account is activated again.'
              : 'The user will be able to sign in to their account again.',
          confirmLabel:
            detailUser.status === 'ACTIVE'
              ? 'Deactivate user'
              : 'Activate user',
          variant: statusConfirmationVariant,
          errorMessage: updateStatusMutation.isError
            ? getIamErrorMessage(
                updateStatusMutation.error,
                'Unable to update this user status.'
              )
            : undefined,
        }
      : confirmation === 'reset-password'
        ? {
            title: 'Reset user password?',
            description:
              "This resets the user's password, revokes active sessions, then queues an account setup email. Delivery is not guaranteed.",
            confirmLabel: 'Reset password',
            errorMessage: resetPasswordMutation.isError
              ? resetPasswordMutation.error instanceof PasswordResetEmailError
                ? `The password was reset, but the account setup email could not be queued. ${getResendSetupEmailErrorMessage(
                    resetPasswordMutation.error.resendError,
                    'Retry the reset action or contact the user through another secure channel.'
                  )}`
                : getIamErrorMessage(
                    resetPasswordMutation.error,
                    'Unable to reset this user password.'
                  )
              : undefined,
          }
        : confirmation === 'revoke-sessions'
          ? {
              title: 'Revoke all active sessions?',
              description:
                'This will sign the user out of all active sessions. They will need to sign in again.',
              confirmLabel: 'Revoke sessions',
              errorMessage: revokeSessionsMutation.isError
                ? getIamErrorMessage(
                    revokeSessionsMutation.error,
                    'Unable to revoke this user sessions.'
                  )
                : undefined,
            }
          : confirmation === 'resend-setup-email'
            ? {
                title: 'Resend account setup email?',
                description:
                  'A new setup link will be queued for this user. Resending invalidates any previous setup link.',
                confirmLabel: 'Resend setup email',
                errorMessage: resendSetupEmailMutation.isError
                  ? getResendSetupEmailErrorMessage(
                      resendSetupEmailMutation.error,
                      'Unable to queue the account setup email.'
                    )
                  : undefined,
              }
            : confirmation === 'delete-user'
              ? {
                  title: 'Permanently delete user?',
                  description:
                    'This permanently removes the IAM account, active sessions, and setup tokens. Audit records and historical business records are retained. You cannot delete your own account or the last active IT Admin.',
                  confirmLabel: 'Delete user permanently',
                  errorMessage: deleteUserMutation.isError
                    ? getDeleteUserErrorMessage(
                        deleteUserMutation.error,
                        'Unable to permanently delete this user.'
                      )
                    : undefined,
                }
              : null;

  return (
    <>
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
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="label-mono text-[10px] text-cyan-ice light:text-primary light:font-bold">
                USER PROFILE
              </div>
              <h2 className="title-display mt-1 truncate text-lg text-foreground">
                {detailUser.display_name || detailUser.username}
              </h2>
              <div className="truncate font-mono text-xs text-muted-foreground">
                {detailUser.email}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {canManageUsers || canEditAccess ? (
                <button
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                  disabled={isMutating}
                  aria-label={`Edit ${detailUser.username}`}
                  className="rounded p-1 hover:bg-white/5 disabled:opacity-50"
                >
                  <Pencil className="text-amber-400 size-4" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                disabled={isMutating}
                aria-label="Close user details"
                className="rounded p-1 hover:bg-white/5 disabled:opacity-50"
              >
                <X className="size-4 text-muted-foreground" />
              </button>
            </div>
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
            <div
              className={`inline-flex items-center gap-2 rounded border px-2.5 py-2 ${ROLE_COLORS[detailUser.role]}`}
            >
              <ShieldCheck className="size-3.5" />
              <span className="label-mono text-[10px]">
                {detailUser.role.replace(/_/g, ' ')}
              </span>
            </div>
            {rolesQuery.isError ? (
              <p role="alert" className="text-xs text-critical">
                {getIamErrorMessage(
                  rolesQuery.error,
                  'Unable to load the role catalog.'
                )}
              </p>
            ) : null}
          </section>

          <section
            className="mt-6 space-y-3"
            aria-labelledby="permissions-heading"
          >
            <div
              className="label-mono text-[10px] text-muted-foreground"
              id="permissions-heading"
            >
              Permissions
            </div>
            {permissionsQuery.isLoading ? (
              <p className="text-xs text-muted-foreground">
                Loading permission catalog...
              </p>
            ) : null}
            {permissionsQuery.isError ? (
              <p role="alert" className="text-xs text-critical">
                {getIamErrorMessage(
                  permissionsQuery.error,
                  'Unable to load the permission catalog.'
                )}
              </p>
            ) : null}
            {!permissionsQuery.isLoading ? (
              <div className="max-h-96 overflow-y-auto">
                <PermissionSelector
                  mode="view"
                  catalog={permissionCatalog}
                  rolePermissions={rolePermissions}
                  additionalPermissions={detailUser.additional_permissions}
                  effectivePermissions={detailUser.effective_permissions}
                />
              </div>
            ) : null}
          </section>

          {canManageUsers ? (
            <section
              className="panel mt-6 space-y-2 p-4"
              aria-label="Quick actions"
            >
              <div className="label-mono text-[10px] text-cyan-ice">
                Danger Zone
              </div>
              {detailUser.status === 'ACTIVE' &&
              detailUser.must_change_password ? (
                <button
                  type="button"
                  onClick={() => openConfirmation('resend-setup-email')}
                  disabled={isMutating}
                  className="inline-flex w-full items-center gap-2 rounded-md border border-border bg-surface-1 px-3 py-2 text-left text-xs disabled:opacity-50"
                >
                  <Mail className="size-3.5 text-cyan-ice" />
                  Resend account setup email
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => openConfirmation('status')}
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
              <button
                type="button"
                onClick={() => openConfirmation('revoke-sessions')}
                disabled={isMutating}
                className="inline-flex w-full items-center gap-2 rounded-md border border-border bg-surface-1 px-3 py-2 text-left text-xs disabled:opacity-50"
              >
                <CircleOff className="size-3.5 text-amber" />
                Revoke all sessions
              </button>
              <button
                type="button"
                onClick={() => openConfirmation('reset-password')}
                disabled={isMutating}
                className="inline-flex w-full items-center gap-2 rounded-md border border-border bg-surface-1 px-3 py-2 text-left text-xs disabled:opacity-50"
              >
                <KeyRound className="size-3.5 text-amber" />
                Reset password
              </button>
              <button
                type="button"
                onClick={() => openConfirmation('delete-user')}
                disabled={isMutating || isCurrentUser}
                className="inline-flex w-full items-center gap-2 rounded-md border border-critical/40 bg-critical/5 px-3 py-2 text-left text-xs text-critical disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                Delete user permanently
              </button>
              {isCurrentUser ? (
                <p className="text-[11px] text-muted-foreground">
                  You cannot delete your own account.
                </p>
              ) : null}
            </section>
          ) : null}
        </section>
      </div>
      {isEditOpen && (canManageUsers || canEditAccess) ? (
        <AddUserModal
          mode="edit"
          user={detailUser}
          onClose={() => setIsEditOpen(false)}
        />
      ) : null}
      {confirmationDetails ? (
        <ConfirmActionDialog
          {...confirmationDetails}
          isPending={isMutating}
          onCancel={() => setConfirmation(null)}
          onConfirm={handleConfirmAction}
        />
      ) : null}
    </>
  );
}
