import { iamApi } from '@/services/identity/iam-service';
import type {
  IamChangePasswordRequest,
  IamCompleteAccountSetupRequest,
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

  completeAccountSetup: (payload: IamCompleteAccountSetupRequest) =>
    iamApi.completeAccountSetup(payload),

  listSsoProviders: () => iamApi.listSsoProviders(),

  startOidcLogin: (providerId: string) => iamApi.startOidcLogin(providerId),

  completeOidcCallback: (
    providerId: string,
    payload: { code: string; state: string }
  ) => iamApi.completeOidcCallback(providerId, payload),
};
