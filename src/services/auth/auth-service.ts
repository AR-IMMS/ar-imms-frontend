import { iamApi } from '@/services/identity/iam-api';
import type { IamChangePasswordRequest, IamLoginRequest } from '@/types/iam';

export const authService = {
  loginBrowser: (payload: IamLoginRequest) => iamApi.loginBrowser(payload),

  refreshBrowserSession: (csrfToken: string) =>
    iamApi.refreshBrowserSession(csrfToken),

  logoutBrowserSession: (csrfToken: string) =>
    iamApi.logoutBrowserSession(csrfToken),

  getCurrentPrincipal: () => iamApi.getCurrentPrincipal(),

  changePassword: (payload: IamChangePasswordRequest) =>
    iamApi.changePassword(payload),
};
