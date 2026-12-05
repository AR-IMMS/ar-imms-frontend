'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type {
  IamCreateUserRequest,
  IamPermissionCode,
  IamRoleCode,
  IamUpdateUserProfileRequest,
  IamUser,
} from '@/types/iam';
import {
  PartialUserUpdateError,
  useCreateUserMutation,
  useEditUserMutation,
} from '@/hooks/identity/use-identity-mutations';
import {
  usePermissionsQuery,
  useRolesQuery,
} from '@/hooks/identity/use-identity-queries';
import { useAuth } from '@/hooks/auth/use-auth';
import { hasPermission } from '@/lib/auth/auth-permissions';
import ModalLayout from '@/components/layout/modal-layout';
import IdentityFields from './components/identity-fields';
import PermissionSelector from './components/permission-selector';
import RoleSelector from './components/role-selector';
import { getIamErrorMessage, getIamFieldError } from './lib/api-error';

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

interface FormErrors {
  display_name?: string;
  username?: string;
  email?: string;
  role?: string;
}

export default function AddUserModal(props: AddUserModalProps) {
  const { onClose } = props;
  const editUser = props.mode === 'edit' ? props.user : null;
  const isEdit = editUser !== null;
  const { user: currentUser } = useAuth();
  const canManageUsers = hasPermission(currentUser, 'user:manage');
  const canGrantPermissions = hasPermission(currentUser, 'user:grant');
  const [displayName, setDisplayName] = useState(editUser?.display_name ?? '');
  const [username, setUsername] = useState(editUser?.username ?? '');
  const [email, setEmail] = useState(editUser?.email ?? '');
  const [selectedRole, setSelectedRole] = useState<IamRoleCode | ''>(
    editUser?.role ?? ''
  );
  const [additionalPermissions, setAdditionalPermissions] = useState<
    IamPermissionCode[]
  >(editUser?.additional_permissions ?? []);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<keyof FormErrors, boolean>>
  >({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(
    null
  );
  const rolesQuery = useRolesQuery();
  const permissionsQuery = usePermissionsQuery(isEdit);
  const roles = rolesQuery.data ?? [];
  const permissionCatalog = permissionsQuery.data ?? [];
  const createUserMutation = useCreateUserMutation((password) => {
    setTemporaryPassword(password);
  });
  const editUserMutation = useEditUserMutation();
  const isPending = createUserMutation.isPending || editUserMutation.isPending;

  const trimmedUsername = username.trim();
  const trimmedEmail = email.trim();
  const trimmedDisplayName = displayName.trim();
  const selectedRoleEntry = roles.find((role) => role.code === selectedRole);
  const roleBaseline = selectedRoleEntry?.permissions ?? [];
  const desiredAdditionalPermissions = [...new Set(additionalPermissions)]
    .filter((permission) => !roleBaseline.includes(permission))
    .sort();
  const roleChanged =
    isEdit &&
    canGrantPermissions &&
    selectedRole !== '' &&
    selectedRole !== editUser.role;
  const profileChanged =
    isEdit &&
    canManageUsers &&
    (trimmedUsername !== editUser.username ||
      trimmedEmail !== editUser.email ||
      trimmedDisplayName !== (editUser.display_name ?? ''));
  const permissionsChanged =
    isEdit &&
    canGrantPermissions &&
    !samePermissions(
      desiredAdditionalPermissions,
      editUser.additional_permissions
    );
  const hasChanges =
    !isEdit || profileChanged || roleChanged || permissionsChanged;
  const roleCatalogRequired = !isEdit || canGrantPermissions;
  const isRoleValid =
    selectedRole !== '' &&
    (!roleCatalogRequired ||
      rolesQuery.isLoading ||
      rolesQuery.isError ||
      roles.some((role) => role.code === selectedRole));
  const isValidUsername =
    trimmedUsername.length >= 3 && trimmedUsername.length <= 64;
  const isValidEmail =
    trimmedEmail.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
  const isValidDisplayName =
    trimmedDisplayName.length === 0 || trimmedDisplayName.length <= 128;
  const shouldValidateIdentity = !isEdit || canManageUsers;
  const isIdentityValid = isValidUsername && isValidEmail && isValidDisplayName;
  const catalogsUnavailable =
    (roleCatalogRequired && rolesQuery.isLoading) ||
    (roleCatalogRequired && rolesQuery.isError) ||
    (isEdit &&
      canGrantPermissions &&
      (permissionsQuery.isLoading || permissionsQuery.isError));
  const canSubmit =
    !isPending &&
    !catalogsUnavailable &&
    (!shouldValidateIdentity || isIdentityValid) &&
    isRoleValid &&
    hasChanges;
  const validationErrors = validateForm();
  const fieldErrors: FormErrors = {
    display_name:
      errors.display_name ??
      (hasSubmitted || touchedFields.display_name
        ? validationErrors.display_name
        : undefined),
    username:
      errors.username ??
      (hasSubmitted || touchedFields.username
        ? validationErrors.username
        : undefined),
    email:
      errors.email ??
      (hasSubmitted || touchedFields.email
        ? validationErrors.email
        : undefined),
    role:
      errors.role ??
      (hasSubmitted || touchedFields.role ? validationErrors.role : undefined),
  };

  function markFieldTouched(field: keyof FormErrors) {
    setTouchedFields((previous) => ({ ...previous, [field]: true }));
  }

  function clearFieldError(field: keyof FormErrors) {
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  function validateForm(): FormErrors {
    const nextErrors: FormErrors = {};

    if (shouldValidateIdentity) {
      if (!isValidUsername) {
        nextErrors.username = trimmedUsername
          ? 'Username must be between 3 and 64 characters.'
          : 'Username is required.';
      }
      if (!isValidEmail) {
        nextErrors.email = trimmedEmail
          ? 'Enter a valid email address (maximum 254 characters).'
          : 'Email address is required.';
      }
      if (!isValidDisplayName) {
        nextErrors.display_name =
          'Display name must be at most 128 characters.';
      }
    }
    if (!isRoleValid) {
      nextErrors.role =
        selectedRole === ''
          ? 'Select a role.'
          : 'Select a role from the IAM catalog.';
    }

    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasSubmitted(true);
    if (isPending) {
      return;
    }

    const nextErrors = validateForm();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || catalogsUnavailable) {
      toast.error('Please correct the highlighted fields.');
      return;
    }

    if (!selectedRole) {
      return;
    }

    if (!isEdit) {
      const payload: IamCreateUserRequest = {
        username: trimmedUsername,
        email: trimmedEmail,
        role: selectedRole,
        ...(trimmedDisplayName ? { display_name: trimmedDisplayName } : {}),
      };

      try {
        await createUserMutation.mutateAsync(payload);
        toast.success('User created. Share the temporary password securely.');
      } catch (error: unknown) {
        setErrors({
          username: getIamFieldError(error, 'username'),
          email: getIamFieldError(error, 'email'),
          display_name: getIamFieldError(error, 'display_name'),
          role: getIamFieldError(error, 'role'),
        });
        toast.error(
          getIamErrorMessage(
            error,
            'Unable to create the user. Please try again.'
          )
        );
      }
      return;
    }

    const profilePayload: IamUpdateUserProfileRequest = {
      username: trimmedUsername,
      email: trimmedEmail,
      display_name: trimmedDisplayName || null,
    };
    const shouldUpdatePermissions =
      canGrantPermissions &&
      (roleChanged
        ? desiredAdditionalPermissions.length > 0
        : permissionsChanged);
    const additionalPermissionsToSave = shouldUpdatePermissions
      ? desiredAdditionalPermissions
      : undefined;

    try {
      await editUserMutation.mutateAsync({
        userId: editUser.id,
        ...(profileChanged ? { profile: profilePayload } : {}),
        ...(roleChanged ? { role: selectedRole } : {}),
        ...(additionalPermissionsToSave !== undefined
          ? { additionalPermissions: additionalPermissionsToSave }
          : {}),
      });
      toast.success('User updated successfully.');
      onClose();
    } catch (error: unknown) {
      if (error instanceof PartialUserUpdateError) {
        onClose();
        toast.error(
          `${error.message} ${getIamErrorMessage(
            error.originalError,
            'Review the latest user details before trying again.'
          )}`
        );
        return;
      }

      setErrors({
        username: getIamFieldError(error, 'username'),
        email: getIamFieldError(error, 'email'),
        display_name: getIamFieldError(error, 'display_name'),
      });
      toast.error(
        getIamErrorMessage(
          error,
          'Unable to update the user. Please try again.'
        )
      );
    }
  }

  const hasTemporaryPassword = !isEdit && temporaryPassword !== null;
  const roleSelectorDisabled = isEdit && !canGrantPermissions;

  return (
    <ModalLayout
      onClose={onClose}
      eyebrow={isEdit ? '// EDIT IAM USER' : '// CREATE IAM USER'}
      title={
        hasTemporaryPassword
          ? 'User Created'
          : isEdit
            ? 'Edit User'
            : 'Add User'
      }
      isPending={isPending}
      maxWidth={isEdit ? 'max-w-5xl' : 'max-w-4xl'}
    >
      {hasTemporaryPassword ? (
        <div className="flex flex-col gap-4 p-6">
          <div
            className="rounded-md border border-amber/40 bg-amber/5 p-4"
            aria-label="One-time temporary password"
          >
            <div className="label-mono text-[10px] text-amber">
              Temporary password — show once
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Securely share this password with the user. It is not stored and
              will be cleared when this window closes.
            </p>
            <input
              aria-label="Temporary password"
              readOnly
              value={temporaryPassword}
              onFocus={(event) => event.currentTarget.select()}
              className="mt-3 w-full select-all rounded border border-border bg-background px-3 py-2 font-mono text-sm text-foreground"
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto rounded-md bg-cyan px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
          <div
            className={`grid grid-cols-1 gap-6 ${
              isEdit ? 'md:grid-cols-2' : ''
            }`}
          >
            <div className="flex flex-col gap-5">
              <IdentityFields
                idPrefix={isEdit ? `edit-user-${editUser.id}` : 'new-user'}
                displayName={displayName}
                username={username}
                email={email}
                errors={fieldErrors}
                isPending={isPending || (isEdit && !canManageUsers)}
                onDisplayNameChange={(value) => {
                  setDisplayName(value);
                  clearFieldError('display_name');
                }}
                onFieldBlur={markFieldTouched}
                onUsernameChange={(value) => {
                  setUsername(value);
                  clearFieldError('username');
                }}
                onEmailChange={(value) => {
                  setEmail(value);
                  clearFieldError('email');
                }}
              />
              <RoleSelector
                idPrefix={isEdit ? `edit-user-${editUser.id}` : 'new-user'}
                roles={roles}
                selectedRole={selectedRole}
                onRoleChange={(role) => {
                  setSelectedRole(role);
                  clearFieldError('role');
                }}
                onBlur={() => markFieldTouched('role')}
                errors={fieldErrors}
                isPending={isPending}
                isLoading={rolesQuery.isLoading}
                isDisabled={roleSelectorDisabled}
              />
              {isEdit && !canManageUsers ? (
                <p className="text-[10px] text-muted-foreground">
                  Your access allows role and permission updates, but profile
                  changes require the user:manage permission.
                </p>
              ) : null}
              {isEdit && canManageUsers && !canGrantPermissions ? (
                <p className="text-[10px] text-muted-foreground">
                  Your access allows profile updates, but role and permission
                  changes require the user:grant permission.
                </p>
              ) : null}
              {rolesQuery.isError ? (
                <p role="alert" className="text-xs text-critical">
                  {getIamErrorMessage(
                    rolesQuery.error,
                    'Unable to load IAM roles.'
                  )}
                </p>
              ) : null}
              {createUserMutation.isError ? (
                <p role="alert" className="text-xs text-critical">
                  {getIamErrorMessage(
                    createUserMutation.error,
                    'Unable to create the user.'
                  )}
                </p>
              ) : null}
              {editUserMutation.isError &&
              !(editUserMutation.error instanceof PartialUserUpdateError) ? (
                <p role="alert" className="text-xs text-critical">
                  {getIamErrorMessage(
                    editUserMutation.error,
                    'Unable to update the user.'
                  )}
                </p>
              ) : null}
            </div>

            {isEdit ? (
              <section
                className="space-y-3"
                aria-label="User permissions by function"
              >
                <div>
                  <h3 className="title-display text-[11px] tracking-wider text-cyan-ice">
                    Permissions
                  </h3>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Role permissions are fixed. Additional permissions can be
                    changed individually or by function.
                  </p>
                </div>
                {permissionsQuery.isError ? (
                  <p role="alert" className="text-xs text-critical">
                    {getIamErrorMessage(
                      permissionsQuery.error,
                      'Unable to load the permission catalog.'
                    )}
                  </p>
                ) : null}
                {permissionsQuery.isLoading ? (
                  <p className="text-xs text-muted-foreground">
                    Loading permission catalog...
                  </p>
                ) : (
                  <div className="max-h-[55vh] overflow-y-auto pr-1">
                    <PermissionSelector
                      mode="edit"
                      catalog={permissionCatalog}
                      rolePermissions={roleBaseline}
                      additionalPermissions={additionalPermissions}
                      effectivePermissions={editUser.effective_permissions}
                      disabled={
                        isPending ||
                        !canGrantPermissions ||
                        rolesQuery.isLoading ||
                        rolesQuery.isError ||
                        permissionsQuery.isError
                      }
                      onAdditionalPermissionsChange={setAdditionalPermissions}
                    />
                  </div>
                )}
              </section>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="label-mono h-9 rounded-md border border-border bg-transparent px-4 py-2 text-[10px] text-muted-foreground transition hover:bg-white/5 hover:text-foreground disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="label-mono flex h-9 items-center justify-center rounded-md bg-cyan px-5 py-2 text-[10px] font-semibold text-primary-foreground transition hover:bg-cyan/90 disabled:opacity-50"
            >
              {isPending
                ? isEdit
                  ? 'Saving...'
                  : 'Creating...'
                : isEdit
                  ? 'Save Changes'
                  : 'Create User'}
            </button>
          </div>
        </form>
      )}
    </ModalLayout>
  );
}

function samePermissions(
  left: readonly IamPermissionCode[],
  right: readonly IamPermissionCode[]
): boolean {
  if (left.length !== right.length) {
    return false;
  }

  const rightPermissions = new Set(right);
  return left.every((permission) => rightPermissions.has(permission));
}
