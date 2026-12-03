import { authService } from '@/services/identity/auth-service';
import { clearAuthState } from '@/lib/auth/browser-session';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { getStoredRefreshToken, useAuthStore } from '@/stores/auth-store';
import type { ApiError } from '@/types/api';

let refreshPromise: Promise<string> | null = null;

export async function handleAuthError(error: ApiError): Promise<string> {
  if (typeof window === 'undefined' || error.status !== 401) {
    throw error;
  }

  const { accessToken } = useAuthStore.getState();
  if (!accessToken) {
    throw error;
  }

  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) {
    clearAuthState();
    throw error;
  }

  if (!refreshPromise) {
    refreshPromise = authService
      .refreshNativeSession(refreshToken)
      .then((session) => {
        useAuthStore.getState().setNativeSession(session.data);
        if (
          queryClient.getQueryState(queryKeys.auth.currentUser())
            ?.fetchStatus !== 'fetching'
        ) {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.auth.currentUser(),
          });
        }
        return session.data.access_token;
      })
      .catch((refreshError: unknown) => {
        clearAuthState();
        throw refreshError;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}
