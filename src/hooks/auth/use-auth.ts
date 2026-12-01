import { useAuthStore } from '@/stores/auth-store';

export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const mustChangePassword = useAuthStore((state) => state.mustChangePassword);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const sessionRestoreError = useAuthStore(
    (state) => state.sessionRestoreError
  );
  const isAuthenticated = useAuthStore(
    (state) =>
      !!state.accessToken && (state.user !== null || state.mustChangePassword)
  );

  return {
    user,
    accessToken,
    mustChangePassword,
    hasHydrated,
    sessionRestoreError,
    isAuthenticated,
  };
}

export function useAuthActions() {
  const setNativeSession = useAuthStore((state) => state.setNativeSession);
  const clearSession = useAuthStore((state) => state.clearSession);
  const setUser = useAuthStore((state) => state.setUser);

  return {
    setNativeSession,
    clearSession,
    setUser,
  };
}
