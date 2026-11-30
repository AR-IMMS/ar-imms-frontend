import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { identityService } from '@/services/identity/identity-service';
import { iamApi } from '@/services/identity/iam-api';
import { queryKeys } from '@/lib/react-query/query-keys';
import type { IamListUsersParams } from '@/types/iam';

const DEFAULT_ROLES_STALE_TIME = 30 * 60_000;
const DEFAULT_USERS_STALE_TIME = 30_000;

export function useRolesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.identity.roles(),
    queryFn: async () => (await iamApi.listRoles()).data,
    enabled,
    staleTime: DEFAULT_ROLES_STALE_TIME,
  });
}

export function usePermissionsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.identity.permissions(),
    queryFn: async () => (await iamApi.listPermissions()).data,
    enabled,
    staleTime: DEFAULT_ROLES_STALE_TIME,
  });
}

export function useUsersQuery(params: IamListUsersParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.identity.users.list(params),
    queryFn: () => iamApi.listUsers(params),
    enabled,
    staleTime: DEFAULT_USERS_STALE_TIME,
    placeholderData: keepPreviousData,
  });
}

export function useTechniciansQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.identity.users.technicians(),
    queryFn: () => identityService.listTechnicians(),
    enabled,
    staleTime: DEFAULT_USERS_STALE_TIME,
  });
}

export function useIamUserByIdQuery(userId: string, enabled = true) {
  const normalizedUserId = userId.trim();

  return useQuery({
    queryKey: queryKeys.identity.users.detailById(normalizedUserId),
    queryFn: async () => (await iamApi.getUser(normalizedUserId)).data,
    enabled: enabled && normalizedUserId.length > 0,
    staleTime: DEFAULT_USERS_STALE_TIME,
  });
}
