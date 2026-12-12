import { useMutation } from '@tanstack/react-query';
import { iamApi } from '@/services/identity/iam-service';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import type {
  IamCreateUserRequest,
  IamCreatedUser,
  IamPermissionCode,
  IamReplaceRoleRequest,
  IamSetUserStatusRequest,
  IamResendSetupEmailResult,
  IamUpdateUserProfileRequest,
  IamUser,
} from '@/types/iam';

type EditUserMutationInput = {
  userId: string;
  profile?: IamUpdateUserProfileRequest;
  role?: IamReplaceRoleRequest['role'];
  additionalPermissions?: IamPermissionCode[];
};

type UserUpdateStep = 'profile' | 'role' | 'permissions';

export class PasswordResetEmailError extends Error {
  readonly resendError: unknown;

  constructor(resendError: unknown) {
    super(
      'The password was reset, but the account setup email could not be queued.'
    );
    this.name = 'PasswordResetEmailError';
    this.resendError = resendError;
  }
}

export class PartialUserUpdateError extends Error {
  readonly completedSteps: UserUpdateStep[];
  readonly originalError: unknown;

  constructor(completedSteps: UserUpdateStep[], originalError: unknown) {
    super(
      `Some user changes (${completedSteps.join(
        ', '
      )}) were saved, but another update failed. The latest user state has been reloaded.`
    );
    this.name = 'PartialUserUpdateError';
    this.completedSteps = completedSteps;
    this.originalError = originalError;
  }
}

function invalidateUserQueries(userId?: string) {
  const invalidations = [
    queryClient.invalidateQueries({
      queryKey: queryKeys.identity.users.all,
    }),
  ];

  if (userId) {
    invalidations.push(
      queryClient.invalidateQueries({
        queryKey: queryKeys.identity.users.detailById(userId),
      })
    );
  }

  return Promise.all(invalidations);
}

function cacheUpdatedUser(user: IamUser) {
  queryClient.setQueryData(queryKeys.identity.users.detailById(user.id), user);
  return invalidateUserQueries(user.id);
}

export function useCreateUserMutation() {
  return useMutation({
    mutationFn: async (
      payload: IamCreateUserRequest
    ): Promise<IamCreatedUser> => (await iamApi.createUser(payload)).data,
    onSuccess: () => invalidateUserQueries(),
    onError: () => invalidateUserQueries(),
  });
}

export function useResendUserSetupEmailMutation() {
  return useMutation({
    mutationFn: async ({
      userId,
    }: {
      userId: string;
    }): Promise<IamResendSetupEmailResult> =>
      (await iamApi.resendUserSetupEmail(userId)).data,
    onSuccess: (_result, { userId }) => invalidateUserQueries(userId),
    onError: (_error, { userId }) => invalidateUserQueries(userId),
  });
}

export function useDeleteUserMutation() {
  return useMutation({
    mutationFn: async ({ userId }: { userId: string }): Promise<void> =>
      iamApi.deleteUser(userId),
    onSuccess: async (_result, { userId }) => {
      queryClient.removeQueries({
        queryKey: queryKeys.identity.users.detailById(userId),
        exact: true,
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.identity.users.all,
      });
    },
    onError: (_error, { userId }) => invalidateUserQueries(userId),
  });
}

export function useEditUserMutation() {
  return useMutation({
    mutationFn: async ({
      userId,
      profile,
      role,
      additionalPermissions,
    }: EditUserMutationInput): Promise<IamUser> => {
      const completedSteps: UserUpdateStep[] = [];
      let updatedUser: IamUser | null = null;
      const hasRequestedUpdate =
        profile !== undefined ||
        role !== undefined ||
        additionalPermissions !== undefined;

      if (!hasRequestedUpdate) {
        throw new Error('No user changes were provided.');
      }

      try {
        if (profile) {
          updatedUser = (await iamApi.updateUserProfile(userId, profile)).data;
          completedSteps.push('profile');
        }
        if (role) {
          updatedUser = (await iamApi.replaceUserRole(userId, { role })).data;
          completedSteps.push('role');
        }
        if (additionalPermissions) {
          updatedUser = (
            await iamApi.replaceUserPermissions(userId, {
              permissions: additionalPermissions,
            })
          ).data;
          completedSteps.push('permissions');
        }

        if (!updatedUser) {
          throw new Error('The IAM API did not return an updated user.');
        }

        return updatedUser;
      } catch (error: unknown) {
        if (completedSteps.length > 0) {
          throw new PartialUserUpdateError(completedSteps, error);
        }
        throw error;
      }
    },
    onSuccess: cacheUpdatedUser,
    onError: (_error, { userId }) => invalidateUserQueries(userId),
  });
}

export function useUpdateUserStatusMutation() {
  return useMutation({
    mutationFn: async ({
      userId,
      payload,
    }: {
      userId: string;
      payload: IamSetUserStatusRequest;
    }): Promise<IamUser> => (await iamApi.setUserStatus(userId, payload)).data,
    onSuccess: cacheUpdatedUser,
    onError: (_error, { userId }) => invalidateUserQueries(userId),
  });
}

export function useResetUserPasswordMutation() {
  return useMutation({
    mutationFn: async ({
      userId,
    }: {
      userId: string;
    }): Promise<IamResendSetupEmailResult> => {
      await iamApi.resetUserPassword(userId);

      try {
        return (await iamApi.resendUserSetupEmail(userId)).data;
      } catch (error: unknown) {
        throw new PasswordResetEmailError(error);
      }
    },
    onSuccess: (_result, { userId }) => invalidateUserQueries(userId),
    onError: (_error, { userId }) => invalidateUserQueries(userId),
  });
}

export function useRevokeUserSessionsMutation() {
  return useMutation({
    mutationFn: async ({ userId }: { userId: string }) =>
      (await iamApi.revokeUserSessions(userId)).data,
    onError: (_error, { userId }) => invalidateUserQueries(userId),
  });
}
