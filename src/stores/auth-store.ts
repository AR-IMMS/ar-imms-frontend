import { create } from 'zustand';
import type {
  IamBrowserLoginResult,
  IamBrowserSessionResult,
  IamCurrentPrincipal,
} from '@/types/iam';

interface AuthState {
  user: IamCurrentPrincipal | null;
  accessToken: string | null;
  csrfToken: string | null;
  mustChangePassword: boolean;
  hasHydrated: boolean;
  sessionRestoreError: string | null;

  setBrowserSession: (
    _session: IamBrowserLoginResult | IamBrowserSessionResult
  ) => void;
  setUser: (_user: IamCurrentPrincipal | null) => void;
  setMustChangePassword: (_required: boolean) => void;
  clearSession: () => void;
  setHasHydrated: (_value: boolean) => void;
  setSessionRestoreError: (_message: string | null) => void;
}

export const CSRF_TOKEN_STORAGE_KEY = 'ar-imms:iam:csrf-token';

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  csrfToken: null,
  mustChangePassword: false,
  hasHydrated: false,
  sessionRestoreError: null,

  setBrowserSession: (session) => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(CSRF_TOKEN_STORAGE_KEY, session.csrf_token);
    }

    set((state) => ({
      accessToken: session.access_token,
      csrfToken: session.csrf_token,
      mustChangePassword:
        'must_change_password' in session
          ? session.must_change_password
          : state.mustChangePassword,
      sessionRestoreError: null,
    }));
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
      csrfToken: null,
      mustChangePassword: false,
      sessionRestoreError: null,
    });

    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(CSRF_TOKEN_STORAGE_KEY);
      window.localStorage.removeItem('auth-store');
    }
  },
  setHasHydrated: (value) => set({ hasHydrated: value }),
  setSessionRestoreError: (message) => set({ sessionRestoreError: message }),
}));
