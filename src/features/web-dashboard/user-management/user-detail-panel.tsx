'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CircleOff,
  KeyRound,
  Mail,
  Pencil,
  ShieldCheck,
  Trash2,
  User,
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
import { DetailSection } from '@/components/common/detail-section';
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

  useEffect(() => {
    if (isEditOpen || confirmation || isMutating) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [confirmation, isEditOpen, isMutating, onClose]);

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
          tabIndex={-1}
          disabled={isMutating}
          className="fixed inset-0 bg-black/45 light:bg-slate-900/25"
          onClick={onClose}
        />
        <aside
          aria-label="User details"
          className="relative z-10 flex h-full w-full max-w-[400px] flex-col overflow-hidden border-l border-border bg-background shadow-xl"
        >
          {/* Sticky Entity Header */}
          <div className="shrink-0 space-y-3 border-b border-border bg-surface-1 px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded border border-entity-node/30 bg-entity-node/10 px-1.5 py-0.5 font-mono text-xs font-semibold uppercase text-entity-node">
                  <User className="size-3" aria-hidden="true" />
                  User
                </span>
                <h2 className="mt-1.5 truncate text-base font-semibold text-foreground text-balance">
                  {detailUser.display_name || detailUser.username}
                </h2>
                <div className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                  {detailUser.email}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {canManageUsers || canEditAccess ? (
                  <button
                    type="button"
                    onClick={() => setIsEditOpen(true)}
                    disabled={isMutating}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isMutating}
                  aria-label="Close user details"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Recessed Body */}
          <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
            {detailQuery.isError ? (
              <p
                role="alert"
                className="rounded-lg border border-critical/30 bg-critical/10 p-3 text-xs text-critical"
              >
                {getIamErrorMessage(
                  detailQuery.error,
                  'Unable to load the latest user details.'
                )}
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <Stat
                label="Status"
                value={detailUser.status}
                mono
                tone={USER_STATUS_TONE_CLASSES[detailUser.status]}
              />
              <Stat
                label="Password Reset"
                value={
                  detailUser.must_change_password ? 'Required' : 'Up to date'
                }
                mono
                tone={
                  detailUser.must_change_password
                    ? 'text-amber uppercase text-sm'
                    : 'text-neon-green uppercase text-sm'
                }
              />
            </div>

            <DetailSection title="Account metadata">
              <dl className="divide-y divide-border text-xs">
                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                  <dt className="text-muted-foreground">Username</dt>
                  <dd className="truncate font-mono font-medium text-foreground">
                    {detailUser.username}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                  <dt className="text-muted-foreground">User ID</dt>
                  <dd>
                    <CopyableUserId value={detailUser.id} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                  <dt className="text-muted-foreground">Created</dt>
                  <dd className="font-mono font-medium tabular-nums text-foreground">
                    {new Date(detailUser.created_at).toLocaleDateString()}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                  <dt className="text-muted-foreground">Updated</dt>
                  <dd className="font-mono font-medium tabular-nums text-foreground">
                    {new Date(detailUser.updated_at).toLocaleDateString()}
                  </dd>
                </div>
              </dl>
            </DetailSection>

            <DetailSection
              title="Role & permissions"
              icon={<ShieldCheck className="size-3.5 text-primary" />}
              rightSlot={
                <span
                  className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-xs font-medium ${ROLE_COLORS[detailUser.role]}`}
                >
                  {detailUser.role.replace(/_/g, ' ')}
                </span>
              }
            >
              <div className="space-y-3 p-3.5">
                {rolesQuery.isError ? (
                  <p role="alert" className="text-xs text-critical">
                    {getIamErrorMessage(
                      rolesQuery.error,
                      'Unable to load the role catalog.'
                    )}
                  </p>
                ) : null}
                {permissionsQuery.isLoading ? (
                  <p className="text-xs text-muted-foreground">
                    Loading permission catalog…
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
                  <div className="custom-scrollbar max-h-80 overflow-y-auto pr-0.5">
                    <PermissionSelector
                      mode="view"
                      catalog={permissionCatalog}
                      rolePermissions={rolePermissions}
                      additionalPermissions={detailUser.additional_permissions}
                      effectivePermissions={detailUser.effective_permissions}
                    />
                  </div>
                ) : null}
              </div>
            </DetailSection>

            {canManageUsers ? (
              <>
                <DetailSection title="Account actions">
                  <div className="space-y-2 p-3.5">
                    {detailUser.status === 'ACTIVE' &&
                    detailUser.must_change_password ? (
                      <button
                        type="button"
                        onClick={() => openConfirmation('resend-setup-email')}
                        disabled={isMutating}
                        className="inline-flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md border border-border bg-surface-2/60 px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                      >
                        <Mail
                          className="size-3.5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span>Resend account setup email</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => openConfirmation('status')}
                      disabled={isMutating}
                      className="inline-flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md border border-border bg-surface-2/60 px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    >
                      {detailUser.status === 'ACTIVE' ? (
                        <UserMinus
                          className="size-3.5 shrink-0 text-amber"
                          aria-hidden="true"
                        />
                      ) : (
                        <UserPlus
                          className="size-3.5 shrink-0 text-neon-green"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {detailUser.status === 'ACTIVE'
                          ? 'Deactivate user'
                          : 'Activate user'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openConfirmation('revoke-sessions')}
                      disabled={isMutating}
                      className="inline-flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md border border-border bg-surface-2/60 px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    >
                      <CircleOff
                        className="size-3.5 shrink-0 text-amber"
                        aria-hidden="true"
                      />
                      <span>Revoke all sessions</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openConfirmation('reset-password')}
                      disabled={isMutating}
                      className="inline-flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md border border-border bg-surface-2/60 px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    >
                      <KeyRound
                        className="size-3.5 shrink-0 text-amber"
                        aria-hidden="true"
                      />
                      <span>Reset password</span>
                    </button>
                  </div>
                </DetailSection>

                <DetailSection
                  title="Danger zone"
                  icon={<AlertTriangle className="size-3.5 text-critical" />}
                  className="border-critical/35"
                >
                  <div className="space-y-2 p-3.5">
                    <button
                      type="button"
                      onClick={() => openConfirmation('delete-user')}
                      disabled={isMutating || isCurrentUser}
                      className="inline-flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md border border-critical/35 bg-critical/10 px-3 py-2 text-left text-xs font-medium text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash2
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Delete user permanently</span>
                    </button>
                    {isCurrentUser ? (
                      <p className="text-xs text-muted-foreground">
                        You cannot delete your own account.
                      </p>
                    ) : null}
                  </div>
                </DetailSection>
              </>
            ) : null}
          </div>
        </aside>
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
