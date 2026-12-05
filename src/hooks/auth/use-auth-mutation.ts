import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import type {
  IamChangePasswordRequest,
  IamCurrentPrincipal,
  IamLoginRequest,
  IamUpdatePresencePreferenceRequest,
} from '@/types/iam';
import { authService } from '@/services/identity/auth-service';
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
      const login = await authService.loginNative(payload);
      useAuthStore.getState().setNativeSession(login.data);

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
    mutationFn: async () => authService.logoutNativeSession(),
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

export function useUpdatePresencePreferenceMutation() {
  return useMutation({
    mutationFn: (payload: IamUpdatePresencePreferenceRequest) =>
      authService.updatePresencePreference(payload),
    onSuccess: (response) => {
      const currentUser = useAuthStore.getState().user;
      if (!currentUser) return;

      const updatedUser = { ...currentUser, ...response.data };
      queryClient.setQueryData(queryKeys.auth.currentUser(), updatedUser);
      useAuthStore.getState().setUser(updatedUser);
    },
  });
}

function isForbidden(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    error.status === 403
  );
}
