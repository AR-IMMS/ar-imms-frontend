'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { IamCreateUserRequest, IamRoleCode } from '@/types/iam';
import { useCreateUserMutation } from '@/hooks/identity/use-identity-mutations';
import { useRolesQuery } from '@/hooks/identity/use-identity-queries';
import ModalLayout from '@/components/layout/modal-layout';
import IdentityFields from './components/identity-fields';
import RoleSelector from './components/role-selector';
import UserPreview from './components/user-preview';
import { getIamErrorMessage, getIamFieldError } from './lib/api-error';

interface AddUserModalProps {
  onClose: () => void;
}

interface FormErrors {
  display_name?: string;
  username?: string;
  email?: string;
  role?: string;
}

export default function AddUserModal({ onClose }: AddUserModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState<IamRoleCode | ''>('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(
    null
  );
  const rolesQuery = useRolesQuery();
  const roles = rolesQuery.data ?? [];
  const selectedRoleEntry =
    roles.find((role) => role.code === selectedRole) ?? null;
  const createUserMutation = useCreateUserMutation((password) => {
    setTemporaryPassword(password);
  });

  function clearFieldError(field: keyof FormErrors) {
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (createUserMutation.isPending) {
      return;
    }

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    const trimmedDisplayName = displayName.trim();
    const nextErrors: FormErrors = {};

    if (trimmedUsername.length < 3 || trimmedUsername.length > 64) {
      nextErrors.username = 'Username must be between 3 and 64 characters.';
    }
    if (
      trimmedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
    ) {
      nextErrors.email =
        'Enter a valid email address (maximum 254 characters).';
    }
    if (trimmedDisplayName.length > 0 && trimmedDisplayName.length > 128) {
      nextErrors.display_name = 'Display name must be at most 128 characters.';
    }
    if (!selectedRole || !roles.some((role) => role.code === selectedRole)) {
      nextErrors.role = 'Select a role from the IAM catalog.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !selectedRole) {
      toast.error('Please correct the highlighted fields.');
      return;
    }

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
  }

  const hasTemporaryPassword = temporaryPassword !== null;

  return (
    <ModalLayout
      onClose={onClose}
      eyebrow="// CREATE IAM USER"
      title={hasTemporaryPassword ? 'User Created' : 'Add User'}
      isPending={createUserMutation.isPending}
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
        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-5 border-r-0 border-border p-6 md:col-span-7 md:border-r"
          >
            <IdentityFields
              displayName={displayName}
              username={username}
              email={email}
              errors={errors}
              isPending={createUserMutation.isPending}
              onDisplayNameChange={(value) => {
                setDisplayName(value);
                clearFieldError('display_name');
              }}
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
              roles={roles}
              selectedRole={selectedRole}
              onRoleChange={(role) => {
                setSelectedRole(role);
                clearFieldError('role');
              }}
              errors={errors}
              isPending={createUserMutation.isPending}
              isLoading={rolesQuery.isLoading}
            />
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
            <div className="mt-2 flex items-center justify-center gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={createUserMutation.isPending}
                className="label-mono h-9 rounded-md border border-border bg-transparent px-4 py-2 text-[10px] text-muted-foreground transition hover:bg-white/5 hover:text-foreground disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  createUserMutation.isPending ||
                  rolesQuery.isLoading ||
                  rolesQuery.isError
                }
                className="label-mono flex h-9 items-center justify-center rounded-md bg-cyan px-5 py-2 text-[10px] font-semibold text-primary-foreground transition hover:bg-cyan/90 disabled:opacity-50"
              >
                {createUserMutation.isPending ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </form>
          <UserPreview
            displayName={displayName}
            username={username}
            email={email}
            selectedRole={selectedRoleEntry}
          />
        </div>
      )}
    </ModalLayout>
  );
}
