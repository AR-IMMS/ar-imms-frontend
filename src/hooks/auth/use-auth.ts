import { useAuthStore } from '@/stores/auth-store';

export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const csrfToken = useAuthStore((state) => state.csrfToken);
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
    csrfToken,
    mustChangePassword,
    hasHydrated,
    sessionRestoreError,
    isAuthenticated,
  };
}

export function useAuthActions() {
  const setBrowserSession = useAuthStore((state) => state.setBrowserSession);
  const clearSession = useAuthStore((state) => state.clearSession);
  const setUser = useAuthStore((state) => state.setUser);

  return {
    setBrowserSession,
    clearSession,
    setUser,
  };
}
