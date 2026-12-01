import { create } from 'zustand';
import type { IamCurrentPrincipal, IamNativeTokenSet } from '@/types/iam';

interface AuthState {
  user: IamCurrentPrincipal | null;
  accessToken: string | null;
  mustChangePassword: boolean;
  hasHydrated: boolean;
  sessionRestoreError: string | null;

  setNativeSession: (_session: IamNativeTokenSet) => void;
  setUser: (_user: IamCurrentPrincipal | null) => void;
  setMustChangePassword: (_required: boolean) => void;
  clearSession: () => void;
  setHasHydrated: (_value: boolean) => void;
  setSessionRestoreError: (_message: string | null) => void;
}

export const REFRESH_TOKEN_STORAGE_KEY = 'ar-imms:iam:refresh-token';
const LEGACY_CSRF_TOKEN_STORAGE_KEY = 'ar-imms:iam:csrf-token';

export function getStoredRefreshToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.sessionStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  mustChangePassword: false,
  hasHydrated: false,
  sessionRestoreError: null,

  setNativeSession: (session) => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(
        REFRESH_TOKEN_STORAGE_KEY,
        session.refresh_token
      );
      window.sessionStorage.removeItem(LEGACY_CSRF_TOKEN_STORAGE_KEY);
    }

    set({
      accessToken: session.access_token,
      mustChangePassword: session.must_change_password,
      sessionRestoreError: null,
    });
  },
  setUser: (user) =>
    set((state) => ({
      user,
      mustChangePassword:
        user?.must_change_password ?? state.mustChangePassword,
    })),
  setMustChangePassword: (required) => set({ mustChangePassword: required }),
  clearSession: () => {
    set({
      user: null,
      accessToken: null,
      mustChangePassword: false,
      sessionRestoreError: null,
    });

    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
      window.sessionStorage.removeItem(LEGACY_CSRF_TOKEN_STORAGE_KEY);
      window.localStorage.removeItem('auth-store');
    }
  },
  setHasHydrated: (value) => set({ hasHydrated: value }),
  setSessionRestoreError: (message) => set({ sessionRestoreError: message }),
}));
