import { authService } from '@/services/auth/auth-service';
import { clearAuthState } from '@/lib/auth/browser-session';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { useAuthStore } from '@/stores/auth-store';
import type { ApiError } from '@/types/api';

let refreshPromise: Promise<string> | null = null;

export async function handleAuthError(error: ApiError): Promise<string> {
  if (typeof window === 'undefined' || error.status !== 401) {
    throw error;
  }

  const { accessToken, csrfToken } = useAuthStore.getState();
  if (!accessToken) {
    throw error;
  }

  if (!csrfToken) {
    clearAuthState();
    throw error;
  }

  if (!refreshPromise) {
    refreshPromise = authService
      .refreshBrowserSession(csrfToken)
      .then((session) => {
        useAuthStore.getState().setBrowserSession(session.data);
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
