'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type {
  IamCreateUserRequest,
  IamCreatedUser,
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
import { getIamErrorMessage, getIamFieldError } from '../lib/api-error';
import {
  getUserFormChanges,
  isIamRoleValid,
  validateUserForm,
  type UserFormErrors,
  type UserFormValidationContext,
} from '../lib/user-form-validation';

type UseUserFormOptions = {
  user: IamUser | null;
  onClose: () => void;
};

export default function useUserForm({ user, onClose }: UseUserFormOptions) {
  const isEdit = user !== null;
  const { user: currentUser } = useAuth();
  const canManageUsers = hasPermission(currentUser, 'user:manage');
  const canGrantPermissions = hasPermission(currentUser, 'user:grant');
  const [displayName, setDisplayName] = useState(user?.display_name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [selectedRole, setSelectedRole] = useState<IamRoleCode | ''>(
    user?.role ?? ''
  );
  const [additionalPermissions, setAdditionalPermissions] = useState<
    IamPermissionCode[]
  >(user?.additional_permissions ?? []);
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<keyof UserFormErrors, boolean>>
  >({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [createdUser, setCreatedUser] = useState<IamCreatedUser | null>(null);
  const rolesQuery = useRolesQuery();
  const permissionsQuery = usePermissionsQuery(isEdit);
  const roles = rolesQuery.data ?? [];
  const permissionCatalog = permissionsQuery.data ?? [];
  const createUserMutation = useCreateUserMutation();
  const editUserMutation = useEditUserMutation();
  const isPending = createUserMutation.isPending || editUserMutation.isPending;
  const roleCatalogRequired = !isEdit || canGrantPermissions;
  const shouldValidateIdentity = !isEdit || canManageUsers;
  const validationContext: UserFormValidationContext = {
    shouldValidateIdentity,
    roleCatalogRequired,
    roles,
    rolesLoading: rolesQuery.isLoading,
    rolesError: rolesQuery.isError,
  };
  const roleBaseline =
    roles.find((role) => role.code === selectedRole)?.permissions ?? [];
  const changes = getUserFormChanges({
    user,
    canManageUsers,
    canGrantPermissions,
    values: { displayName, username, email, selectedRole },
    additionalPermissions,
    roleBaseline,
  });
  const trimmedUsername = username.trim();
  const trimmedEmail = email.trim();
  const trimmedDisplayName = displayName.trim();
  const isRoleValid = isIamRoleValid(selectedRole, validationContext);
  const validationErrors = validateUserForm(
    { displayName, username, email, selectedRole },
    validationContext
  );
  const fieldErrors: UserFormErrors = {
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
  const catalogsUnavailable =
    (roleCatalogRequired && rolesQuery.isLoading) ||
    (roleCatalogRequired && rolesQuery.isError) ||
    (isEdit &&
      canGrantPermissions &&
      (permissionsQuery.isLoading || permissionsQuery.isError));
  const isIdentityValid =
    validationErrors.username === undefined &&
    validationErrors.email === undefined &&
    validationErrors.display_name === undefined;
  const canSubmit =
    !isPending &&
    !catalogsUnavailable &&
    (!shouldValidateIdentity || isIdentityValid) &&
    isRoleValid &&
    changes.hasChanges;

  function markFieldTouched(field: keyof UserFormErrors) {
    setTouchedFields((previous) => ({ ...previous, [field]: true }));
  }

  function clearFieldError(field: keyof UserFormErrors) {
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  function handleDisplayNameChange(value: string) {
    setDisplayName(value);
    clearFieldError('display_name');
  }

  function handleUsernameChange(value: string) {
    setUsername(value);
    clearFieldError('username');
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    clearFieldError('email');
  }

  function handleRoleChange(role: IamRoleCode | '') {
    setSelectedRole(role);
    clearFieldError('role');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasSubmitted(true);
    if (isPending) return;

    const nextErrors = validateUserForm(
      { displayName, username, email, selectedRole },
      validationContext
    );
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || catalogsUnavailable) {
      toast.error('Please correct the highlighted fields.');
      return;
    }
    if (!selectedRole) return;

    if (!user) {
      const payload: IamCreateUserRequest = {
        username: trimmedUsername,
        email: trimmedEmail,
        role: selectedRole,
        ...(trimmedDisplayName ? { display_name: trimmedDisplayName } : {}),
      };

      try {
        const created = await createUserMutation.mutateAsync(payload);
        setCreatedUser(created);
        toast.success('User created. The account setup email has been queued.');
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
      (changes.roleChanged
        ? changes.desiredAdditionalPermissions.length > 0
        : changes.permissionsChanged);
    const additionalPermissionsToSave = shouldUpdatePermissions
      ? changes.desiredAdditionalPermissions
      : undefined;

    try {
      await editUserMutation.mutateAsync({
        userId: user.id,
        ...(changes.profileChanged ? { profile: profilePayload } : {}),
        ...(changes.roleChanged ? { role: selectedRole } : {}),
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

  const createErrorMessage = createUserMutation.isError
    ? getIamErrorMessage(createUserMutation.error, 'Unable to create the user.')
    : undefined;
  const editErrorMessage =
    editUserMutation.isError &&
    !(editUserMutation.error instanceof PartialUserUpdateError)
      ? getIamErrorMessage(editUserMutation.error, 'Unable to update the user.')
      : undefined;

  return {
    additionalPermissions,
    canGrantPermissions,
    canManageUsers,
    canSubmit,
    createErrorMessage,
    displayName,
    editErrorMessage,
    email,
    fieldErrors,
    handleDisplayNameChange,
    handleEmailChange,
    handleSubmit,
    handleUsernameChange,
    handleRoleChange,
    isEdit,
    isPending,
    markFieldTouched,
    permissionCatalog,
    permissionsErrorMessage: permissionsQuery.isError
      ? getIamErrorMessage(
          permissionsQuery.error,
          'Unable to load the permission catalog.'
        )
      : '',
    permissionsIsError: permissionsQuery.isError,
    permissionsIsLoading: permissionsQuery.isLoading,
    roleBaseline,
    roleSelectorDisabled: isEdit && !canGrantPermissions,
    roles,
    rolesErrorMessage: rolesQuery.isError
      ? getIamErrorMessage(rolesQuery.error, 'Unable to load IAM roles.')
      : '',
    rolesIsError: rolesQuery.isError,
    rolesIsLoading: rolesQuery.isLoading,
    selectedRole,
    setAdditionalPermissions,
    createdUser,
    username,
  };
}
