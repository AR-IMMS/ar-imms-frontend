'use client';

import type { IamUser } from '@/types/iam';
import ModalLayout from '@/components/layout/modal-layout';
import EditPermissionsPanel from './components/edit-permissions-panel';
import IdentityFields from './components/identity-fields';
import RoleSelector from './components/role-selector';
import useUserForm from './hooks/use-user-form';

type AddUserModalProps =
  | {
      mode?: 'create';
      onClose: () => void;
      user?: never;
    }
  | {
      mode: 'edit';
      onClose: () => void;
      user: IamUser;
    };

export default function AddUserModal(props: AddUserModalProps) {
  const { onClose } = props;
  const user = props.mode === 'edit' ? props.user : null;
  const form = useUserForm({ user, onClose });

  return (
    <ModalLayout
      onClose={onClose}
      eyebrow={form.isEdit ? '// EDIT IAM USER' : '// CREATE IAM USER'}
      title={form.isEdit ? 'Edit User' : 'Add User'}
      isPending={form.isPending}
      maxWidth={form.isEdit ? 'max-w-5xl' : 'max-w-4xl'}
    >
      <form
        onSubmit={form.handleSubmit}
        className="custom-scrollbar flex flex-col gap-5 overflow-y-auto p-6"
      >
        <div
          className={`grid grid-cols-1 gap-6 ${
            form.isEdit ? 'md:grid-cols-2' : ''
          }`}
        >
          <div className="flex flex-col gap-5">
            <IdentityFields
              idPrefix={user ? `edit-user-${user.id}` : 'new-user'}
              displayName={form.displayName}
              username={form.username}
              email={form.email}
              errors={form.fieldErrors}
              isPending={
                form.isPending || (form.isEdit && !form.canManageUsers)
              }
              onDisplayNameChange={form.handleDisplayNameChange}
              onFieldBlur={form.markFieldTouched}
              onUsernameChange={form.handleUsernameChange}
              onEmailChange={form.handleEmailChange}
            />
            <RoleSelector
              idPrefix={user ? `edit-user-${user.id}` : 'new-user'}
              roles={form.roles}
              selectedRole={form.selectedRole}
              onRoleChange={form.handleRoleChange}
              onBlur={() => form.markFieldTouched('role')}
              errors={form.fieldErrors}
              isPending={form.isPending}
              isLoading={form.rolesIsLoading}
              isDisabled={form.roleSelectorDisabled}
            />
            {form.isEdit && !form.canManageUsers ? (
              <p className="text-xs text-muted-foreground">
                Your access allows role and permission updates, but profile
                changes require the user:manage permission.
              </p>
            ) : null}
            {form.isEdit && form.canManageUsers && !form.canGrantPermissions ? (
              <p className="text-xs text-muted-foreground">
                Your access allows profile updates, but role and permission
                changes require the user:grant permission.
              </p>
            ) : null}
            {form.rolesIsError ? (
              <p role="alert" className="text-xs text-critical">
                {form.rolesErrorMessage}
              </p>
            ) : null}
            {form.createErrorMessage ? (
              <p role="alert" className="text-xs text-critical">
                {form.createErrorMessage}
              </p>
            ) : null}
            {form.editErrorMessage ? (
              <p role="alert" className="text-xs text-critical">
                {form.editErrorMessage}
              </p>
            ) : null}
          </div>

          {user ? (
            <EditPermissionsPanel
              catalog={form.permissionCatalog}
              roleBaseline={form.roleBaseline}
              additionalPermissions={form.additionalPermissions}
              effectivePermissions={user.effective_permissions}
              isLoading={form.permissionsIsLoading}
              isError={form.permissionsIsError}
              errorMessage={form.permissionsErrorMessage}
              disabled={
                form.isPending ||
                !form.canGrantPermissions ||
                form.rolesIsLoading ||
                form.rolesIsError ||
                form.permissionsIsError
              }
              onAdditionalPermissionsChange={form.setAdditionalPermissions}
            />
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={form.isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!form.canSubmit}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-md bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            {form.isPending
              ? form.isEdit
                ? 'Saving…'
                : 'Creating…'
              : form.isEdit
                ? 'Save Changes'
                : 'Create User'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
