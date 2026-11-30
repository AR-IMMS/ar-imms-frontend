import type { ApiError } from '@/types/api';
import { authService } from '@/services/auth/auth-service';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { CSRF_TOKEN_STORAGE_KEY, useAuthStore } from '@/stores/auth-store';

let restorePromise: Promise<void> | null = null;

export function restoreBrowserSession(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }

  restorePromise ??= restoreSession();
  return restorePromise;
}

export function clearAuthState(redirectToLogin = true): void {
  useAuthStore.getState().clearSession();
  queryClient.removeQueries({ queryKey: queryKeys.auth.all });
  queryClient.removeQueries({ queryKey: queryKeys.identity.all });

  if (typeof window === 'undefined') {
    return;
  }

  if (redirectToLogin && window.location.pathname !== '/login') {
    window.location.assign(
      '/login?callbackUrl=' + encodeURIComponent(window.location.pathname)
    );
  }
}

async function restoreSession(): Promise<void> {
  const store = useAuthStore.getState();
  store.setHasHydrated(false);
  let sessionRefreshed = false;

  try {
    window.localStorage.removeItem('auth-store');
    const csrfToken = window.sessionStorage.getItem(CSRF_TOKEN_STORAGE_KEY);

    if (!csrfToken) {
      store.clearSession();
      return;
    }

    const session = await authService.refreshBrowserSession(csrfToken);
    useAuthStore.getState().setBrowserSession(session.data);
    sessionRefreshed = true;

    const principal = await authService.getCurrentPrincipal();
    queryClient.setQueryData(queryKeys.auth.currentUser(), principal.data);
    useAuthStore.getState().setUser(principal.data);
  } catch (error: unknown) {
    if (sessionRefreshed && isForbidden(error)) {
      useAuthStore.getState().setMustChangePassword(true);
      return;
    }

    useAuthStore.getState().clearSession();
    queryClient.removeQueries({ queryKey: queryKeys.auth.all });

    if (!isExpectedSessionFailure(error)) {
      useAuthStore
        .getState()
        .setSessionRestoreError(
          'Your session could not be restored. Please sign in again.'
        );
    }
  } finally {
    useAuthStore.getState().setHasHydrated(true);
  }
}

function isExpectedSessionFailure(error: unknown): boolean {
  const apiError = getApiError(error);
  return (
    apiError !== null && (apiError.status === 401 || apiError.status === 403)
  );
}

function isForbidden(error: unknown): boolean {
  return getApiError(error)?.status === 403;
}

function getApiError(error: unknown): ApiError | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number' &&
    'code' in error &&
    typeof error.code === 'string' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return {
      status: error.status,
      code: error.code,
      message: error.message,
    };
  }

  return null;
}
