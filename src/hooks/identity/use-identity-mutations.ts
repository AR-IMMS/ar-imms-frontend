import { useMutation } from '@tanstack/react-query';
import { iamApi } from '@/services/identity/iam-service';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import type {
  IamCreateUserRequest,
  IamReplacePermissionsRequest,
  IamReplaceRoleRequest,
  IamSetUserStatusRequest,
  IamUser,
} from '@/types/iam';

type TemporaryPasswordHandler = (_password: string) => void;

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

export function useCreateUserMutation(
  onTemporaryPassword: TemporaryPasswordHandler
) {
  return useMutation({
    mutationFn: async (payload: IamCreateUserRequest): Promise<IamUser> => {
      const { data } = await iamApi.createUser(payload);
      const { temporary_password: temporaryPassword, ...createdUser } = data;
      onTemporaryPassword(temporaryPassword);
      return createdUser;
    },
    onSuccess: () => invalidateUserQueries(),
    onError: () => invalidateUserQueries(),
  });
}

export function useUpdateUserRoleMutation() {
  return useMutation({
    mutationFn: async ({
      userId,
      payload,
    }: {
      userId: string;
      payload: IamReplaceRoleRequest;
    }): Promise<IamUser> =>
      (await iamApi.replaceUserRole(userId, payload)).data,
    onSuccess: cacheUpdatedUser,
    onError: (_error, { userId }) => invalidateUserQueries(userId),
  });
}

export function useReplaceUserPermissionsMutation() {
  return useMutation({
    mutationFn: async ({
      userId,
      payload,
    }: {
      userId: string;
      payload: IamReplacePermissionsRequest;
    }): Promise<IamUser> =>
      (await iamApi.replaceUserPermissions(userId, payload)).data,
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

export function useResetUserPasswordMutation(
  onTemporaryPassword: TemporaryPasswordHandler
) {
  return useMutation({
    mutationFn: async ({ userId }: { userId: string }) => {
      const { data } = await iamApi.resetUserPassword(userId);
      onTemporaryPassword(data.temporary_password);
      return data.must_change_password;
    },
    onSuccess: (_mustChangePassword, { userId }) =>
      invalidateUserQueries(userId),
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
