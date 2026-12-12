import type {
  IamPermissionCode,
  IamRoleCatalogEntry,
  IamRoleCode,
  IamUser,
} from '@/types/iam';

export interface UserFormErrors {
  display_name?: string;
  username?: string;
  email?: string;
  role?: string;
}

export interface UserFormValues {
  displayName: string;
  username: string;
  email: string;
  selectedRole: IamRoleCode | '';
}

export interface UserFormValidationContext {
  shouldValidateIdentity: boolean;
  roleCatalogRequired: boolean;
  roles: readonly Pick<IamRoleCatalogEntry, 'code'>[];
  rolesLoading: boolean;
  rolesError: boolean;
}

export interface UserFormChangesInput {
  user: IamUser | null;
  canManageUsers: boolean;
  canGrantPermissions: boolean;
  values: UserFormValues;
  additionalPermissions: readonly IamPermissionCode[];
  roleBaseline: readonly IamPermissionCode[];
}

export interface UserFormChanges {
  hasChanges: boolean;
  profileChanged: boolean;
  roleChanged: boolean;
  permissionsChanged: boolean;
  desiredAdditionalPermissions: IamPermissionCode[];
}

export function isIamRoleValid(
  role: IamRoleCode | '',
  context: Omit<UserFormValidationContext, 'shouldValidateIdentity'>
): boolean {
  return (
    role !== '' &&
    (!context.roleCatalogRequired ||
      context.rolesLoading ||
      context.rolesError ||
      context.roles.some((availableRole) => availableRole.code === role))
  );
}

export function validateUserForm(
  values: UserFormValues,
  context: UserFormValidationContext
): UserFormErrors {
  const username = values.username.trim();
  const email = values.email.trim();
  const displayName = values.displayName.trim();
  const isValidUsername = username.length >= 3 && username.length <= 64;
  const isValidEmail =
    email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isValidDisplayName =
    displayName.length === 0 || displayName.length <= 128;
  const isRoleValid = isIamRoleValid(values.selectedRole, context);
  const errors: UserFormErrors = {};

  if (context.shouldValidateIdentity) {
    if (!isValidUsername) {
      errors.username = username
        ? 'Username must be between 3 and 64 characters.'
        : 'Username is required.';
    }
    if (!isValidEmail) {
      errors.email = email
        ? 'Enter a valid email address (maximum 254 characters).'
        : 'Email address is required.';
    }
    if (!isValidDisplayName) {
      errors.display_name = 'Display name must be at most 128 characters.';
    }
  }
  if (!isRoleValid) {
    errors.role =
      values.selectedRole === ''
        ? 'Select a role.'
        : 'Select a role from the IAM catalog.';
  }

  return errors;
}

export function samePermissions(
  left: readonly IamPermissionCode[],
  right: readonly IamPermissionCode[]
): boolean {
  if (left.length !== right.length) {
    return false;
  }

  const rightPermissions = new Set(right);
  return left.every((permission) => rightPermissions.has(permission));
}

export function getUserFormChanges({
  user,
  canManageUsers,
  canGrantPermissions,
  values,
  additionalPermissions,
  roleBaseline,
}: UserFormChangesInput): UserFormChanges {
  const trimmedUsername = values.username.trim();
  const trimmedEmail = values.email.trim();
  const trimmedDisplayName = values.displayName.trim();
  const desiredAdditionalPermissions = [...new Set(additionalPermissions)]
    .filter((permission) => !roleBaseline.includes(permission))
    .sort();
  const roleChanged =
    user !== null &&
    canGrantPermissions &&
    values.selectedRole !== '' &&
    values.selectedRole !== user.role;
  const profileChanged =
    user !== null &&
    canManageUsers &&
    (trimmedUsername !== user.username ||
      trimmedEmail !== user.email ||
      trimmedDisplayName !== (user.display_name ?? ''));
  const permissionsChanged =
    user !== null &&
    canGrantPermissions &&
    !samePermissions(desiredAdditionalPermissions, user.additional_permissions);

  return {
    hasChanges:
      user === null || profileChanged || roleChanged || permissionsChanged,
    profileChanged,
    roleChanged,
    permissionsChanged,
    desiredAdditionalPermissions,
  };
}
