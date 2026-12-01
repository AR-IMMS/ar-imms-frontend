import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ApiError } from '@/types/api';
import type {
  IamChangePasswordRequest,
  IamCurrentPrincipal,
  IamLoginRequest,
} from '@/types/iam';
import { authService } from '@/services/auth/auth-service';
import { clearAuthState } from '@/lib/auth/browser-session';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { useAuthStore } from '@/stores/auth-store';

export type LoginResult =
  | { user: null; mustChangePassword: true }
  | { user: IamCurrentPrincipal; mustChangePassword: false };

export function useLoginMutation() {
  return useMutation({
    mutationFn: async (payload: IamLoginRequest): Promise<LoginResult> => {
      const login = await authService.loginBrowser(payload);
      useAuthStore.getState().setBrowserSession(login.data);

      if (login.data.must_change_password) {
        return { user: null, mustChangePassword: true };
      }

      try {
        const principal = await authService.getCurrentPrincipal();
        if (principal.data.must_change_password) {
          queryClient.setQueryData(
            queryKeys.auth.currentUser(),
            principal.data
          );
          useAuthStore.getState().setUser(principal.data);
          return { user: null, mustChangePassword: true };
        }
        queryClient.setQueryData(queryKeys.auth.currentUser(), principal.data);
        useAuthStore.getState().setUser(principal.data);
        return { user: principal.data, mustChangePassword: false };
      } catch (error: unknown) {
        if (isForbidden(error)) {
          useAuthStore.getState().setMustChangePassword(true);
          return { user: null, mustChangePassword: true };
        }
        clearAuthState(false);
        throw error;
      }
    },
  });
}

export function useLogoutMutation() {
  return useMutation({
    mutationFn: async () => {
      const csrfToken = useAuthStore.getState().csrfToken;
      if (!csrfToken) {
        throw missingCsrfTokenError();
      }
      return authService.logoutBrowserSession(csrfToken);
    },
    onSuccess: () => {
      clearAuthState();
    },
    onError: () => {
      clearAuthState();
      toast.error('Unable to sign out. Please try again.');
    },
  });
}

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: async (
      payload: IamChangePasswordRequest
    ): Promise<IamCurrentPrincipal> => {
      await authService.changePassword(payload);

      try {
        const principal = await authService.getCurrentPrincipal();
        return principal.data;
      } catch (error: unknown) {
        clearAuthState();
        throw error;
      }
    },
    onSuccess: (principal) => {
      queryClient.setQueryData(queryKeys.auth.currentUser(), principal);
      useAuthStore.getState().setUser(principal);
    },
  });
}

function missingCsrfTokenError(): ApiError {
  return {
    status: 401,
    code: 'MISSING_CSRF_TOKEN',
    message: 'The browser session is missing its CSRF token.',
  };
}

function isForbidden(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    error.status === 403
  );
}
