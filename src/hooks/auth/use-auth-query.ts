import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { authService } from '@/services/identity/auth-service';
import { queryKeys } from '@/lib/react-query/query-keys';
import { useAuthStore } from '@/stores/auth-store';
import type { IamRoleCode } from '@/types/iam';

const DEFAULT_AUTH_STALE_TIME = 5 * 60_000;

export function useCurrentUser(enabled = true) {
  const query = useQuery({
    queryKey: queryKeys.auth.currentUser(),
    queryFn: async () => (await authService.getCurrentPrincipal()).data,
    enabled,
    staleTime: DEFAULT_AUTH_STALE_TIME,
  });

  useEffect(() => {
    if (query.data) {
      useAuthStore.getState().setUser(query.data);
    }
  }, [query.data]);

  return query;
}

export function useUserRole(): IamRoleCode[] {
  const role = useAuthStore((state) => state.user?.role);
  return role ? [role] : [];
}

export function useUserAvatar(): string | null {
  return null;
}

export function useHasRole(role: IamRoleCode) {
  return useUserRole().includes(role);
}
