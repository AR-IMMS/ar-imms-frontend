import { iamApi } from '@/services/identity/iam-service';
import type {
  IamChangePasswordRequest,
  IamLoginRequest,
  IamUpdatePresencePreferenceRequest,
} from '@/types/iam';

export const authService = {
  loginNative: (payload: IamLoginRequest) => iamApi.loginNative(payload),

  refreshNativeSession: (refreshToken: string) =>
    iamApi.refreshNativeSession(refreshToken),

  logoutNativeSession: () => iamApi.logoutNativeSession(),

  getCurrentPrincipal: () => iamApi.getCurrentPrincipal(),

  renewPresenceHeartbeat: () => iamApi.renewPresenceHeartbeat(),

  updatePresencePreference: (payload: IamUpdatePresencePreferenceRequest) =>
    iamApi.updatePresencePreference(payload),

  changePassword: (payload: IamChangePasswordRequest) =>
    iamApi.changePassword(payload),
};
