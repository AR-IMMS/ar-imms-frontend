import { iamApi } from '@/services/identity/iam-service';
import type { IamChangePasswordRequest, IamLoginRequest } from '@/types/iam';

export const authService = {
  loginNative: (payload: IamLoginRequest) => iamApi.loginNative(payload),

  refreshNativeSession: (refreshToken: string) =>
    iamApi.refreshNativeSession(refreshToken),

  logoutNativeSession: () => iamApi.logoutNativeSession(),

  getCurrentPrincipal: () => iamApi.getCurrentPrincipal(),

  changePassword: (payload: IamChangePasswordRequest) =>
    iamApi.changePassword(payload),
};
