import type {
  IamChangePasswordRequest,
  IamChangePasswordResult,
  IamCompleteAccountSetupRequest,
  IamCompleteAccountSetupResult,
  IamCreateUserRequest,
  IamCreatedUser,
  IamCurrentPrincipal,
  IamListResponse,
  IamListUsersParams,
  IamNativeRefreshRequest,
  IamNativeTokenSet,
  IamPermissionCatalogEntry,
  IamPresencePreferenceResult,
  IamReplacePermissionsRequest,
  IamReplaceRoleRequest,
  IamRevokeSessionsResult,
  IamResendSetupEmailResult,
  IamRoleCatalogEntry,
  IamSetUserStatusRequest,
  IamSingleResponse,
  IamSsoProvider,
  IamSsoStartResponse,
  IamTemporaryCredentialResult,
  IamUpdatePresencePreferenceRequest,
  IamUpdateUserProfileRequest,
  IamUser,
  IamUserDirectoryEntry,
  IamLoginRequest,
} from '@/types/iam';
import { IAM_API_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import {
  httpGetCursorList,
  httpGetSingle,
  httpPatchSingle,
  httpDeleteNoContent,
  httpPostNoContent,
  httpPostSingle,
  httpPutSingle,
} from '@/lib/http/http-methods';
import { useAuthStore } from '@/stores/auth-store';
import type { ApiError } from '@/types/api';
import buildQueryString from '@/lib/utils/buildQueryString';

const IDENTITY_REQUEST_OPTIONS = { service: 'identity' } as const;

export const iamApi = {
  loginNative: (
    payload: IamLoginRequest
  ): Promise<IamSingleResponse<IamNativeTokenSet>> =>
    httpPostSingle(IAM_API_ENDPOINTS.NATIVE_LOGIN, payload, {
      ...IDENTITY_REQUEST_OPTIONS,
      cache: 'no-store',
      credentials: 'omit',
      skipAuthHooks: true,
    }),

  refreshNativeSession: (
    refreshToken: string
  ): Promise<IamSingleResponse<IamNativeTokenSet>> => {
    const payload: IamNativeRefreshRequest = {
      refresh_token: refreshToken,
    };

    return httpPostSingle(IAM_API_ENDPOINTS.NATIVE_REFRESH, payload, {
      ...IDENTITY_REQUEST_OPTIONS,
      cache: 'no-store',
      credentials: 'omit',
      skipAuthHooks: true,
    });
  },

  logoutNativeSession: (): Promise<void> =>
    httpPostNoContent(IAM_API_ENDPOINTS.NATIVE_LOGOUT, {
      ...IDENTITY_REQUEST_OPTIONS,
      cache: 'no-store',
      credentials: 'omit',
    }),

  getCurrentPrincipal: (): Promise<IamSingleResponse<IamCurrentPrincipal>> =>
    httpGetSingle(
      IAM_API_ENDPOINTS.CURRENT_PRINCIPAL,
      IDENTITY_REQUEST_OPTIONS
    ),

  renewPresenceHeartbeat: (): Promise<void> =>
    httpPostNoContent(
      IAM_API_ENDPOINTS.PRESENCE_HEARTBEAT,
      getPresenceRequestOptions()
    ),

  updatePresencePreference: (
    payload: IamUpdatePresencePreferenceRequest
  ): Promise<IamSingleResponse<IamPresencePreferenceResult>> =>
    httpPutSingle(
      IAM_API_ENDPOINTS.PRESENCE_PREFERENCE,
      payload,
      getPresenceRequestOptions()
    ),

  changePassword: (
    payload: IamChangePasswordRequest
  ): Promise<IamSingleResponse<IamChangePasswordResult>> =>
    httpPostSingle(IAM_API_ENDPOINTS.CHANGE_PASSWORD, payload, {
      ...IDENTITY_REQUEST_OPTIONS,
      cache: 'no-store',
    }),

  completeAccountSetup: (
    payload: IamCompleteAccountSetupRequest
  ): Promise<IamSingleResponse<IamCompleteAccountSetupResult>> =>
    httpPostSingle(IAM_API_ENDPOINTS.ACCOUNT_SETUP, payload, {
      ...IDENTITY_REQUEST_OPTIONS,
      cache: 'no-store',
      credentials: 'omit',
      skipAuthHooks: true,
    }),

  listUsers: async (
    params: IamListUsersParams = {}
  ): Promise<IamListResponse<IamUserDirectoryEntry>> => {
    return httpGetCursorList<IamUserDirectoryEntry>(
      `${IAM_API_ENDPOINTS.USERS}${buildQueryString(params)}`,
      IDENTITY_REQUEST_OPTIONS
    );
  },

  getUser: (userId: string): Promise<IamSingleResponse<IamUser>> =>
    httpGetSingle(
      IAM_API_ENDPOINTS.USER_BY_ID(userId),
      IDENTITY_REQUEST_OPTIONS
    ),

  deleteUser: (userId: string): Promise<void> =>
    httpDeleteNoContent(IAM_API_ENDPOINTS.USER_BY_ID(userId), {
      ...IDENTITY_REQUEST_OPTIONS,
      cache: 'no-store',
    }),

  createUser: (
    payload: IamCreateUserRequest
  ): Promise<IamSingleResponse<IamCreatedUser>> =>
    httpPostSingle(IAM_API_ENDPOINTS.USERS, payload, {
      ...IDENTITY_REQUEST_OPTIONS,
      cache: 'no-store',
    }),

  updateUserProfile: (
    userId: string,
    payload: IamUpdateUserProfileRequest
  ): Promise<IamSingleResponse<IamUser>> =>
    httpPatchSingle(
      IAM_API_ENDPOINTS.USER_BY_ID(userId),
      payload,
      IDENTITY_REQUEST_OPTIONS
    ),

  replaceUserRole: (
    userId: string,
    payload: IamReplaceRoleRequest
  ): Promise<IamSingleResponse<IamUser>> =>
    httpPutSingle(
      IAM_API_ENDPOINTS.USER_ROLE(userId),
      payload,
      IDENTITY_REQUEST_OPTIONS
    ),

  replaceUserPermissions: (
    userId: string,
    payload: IamReplacePermissionsRequest
  ): Promise<IamSingleResponse<IamUser>> =>
    httpPutSingle(
      IAM_API_ENDPOINTS.USER_ADDITIONAL_PERMISSIONS(userId),
      payload,
      IDENTITY_REQUEST_OPTIONS
    ),

  setUserStatus: (
    userId: string,
    payload: IamSetUserStatusRequest
  ): Promise<IamSingleResponse<IamUser>> =>
    httpPutSingle(
      IAM_API_ENDPOINTS.USER_STATUS(userId),
      payload,
      IDENTITY_REQUEST_OPTIONS
    ),

  resetUserPassword: (
    userId: string
  ): Promise<IamSingleResponse<IamTemporaryCredentialResult>> =>
    httpPostSingle(IAM_API_ENDPOINTS.USER_RESET_PASSWORD(userId), undefined, {
      ...IDENTITY_REQUEST_OPTIONS,
      cache: 'no-store',
    }),

  resendUserSetupEmail: (
    userId: string
  ): Promise<IamSingleResponse<IamResendSetupEmailResult>> =>
    httpPostSingle(
      IAM_API_ENDPOINTS.USER_SETUP_EMAIL_RESEND(userId),
      undefined,
      {
        ...IDENTITY_REQUEST_OPTIONS,
        cache: 'no-store',
      }
    ),

  revokeUserSessions: (
    userId: string
  ): Promise<IamSingleResponse<IamRevokeSessionsResult>> =>
    httpPostSingle(
      IAM_API_ENDPOINTS.USER_REVOKE_SESSIONS(userId),
      undefined,
      IDENTITY_REQUEST_OPTIONS
    ),

  listRoles: (): Promise<IamSingleResponse<IamRoleCatalogEntry[]>> =>
    httpGetSingle(IAM_API_ENDPOINTS.ROLES, IDENTITY_REQUEST_OPTIONS),

  listPermissions: (): Promise<
    IamSingleResponse<IamPermissionCatalogEntry[]>
  > => httpGetSingle(IAM_API_ENDPOINTS.PERMISSIONS, IDENTITY_REQUEST_OPTIONS),

  listSsoProviders: (): Promise<{ providers: IamSsoProvider[] }> =>
    httpGetSingle<{ providers: IamSsoProvider[] }>(
      IAM_API_ENDPOINTS.SSO_PROVIDERS,
      {
        ...IDENTITY_REQUEST_OPTIONS,
        skipAuthHooks: true,
      }
    ) as unknown as Promise<{ providers: IamSsoProvider[] }>,

  startOidcLogin: (providerId: string): Promise<IamSsoStartResponse> =>
    httpGetSingle<IamSsoStartResponse>(
      IAM_API_ENDPOINTS.SSO_OIDC_START(providerId),
      {
        ...IDENTITY_REQUEST_OPTIONS,
        cache: 'no-store',
        skipAuthHooks: true,
      }
    ) as unknown as Promise<IamSsoStartResponse>,

  completeOidcCallback: (
    providerId: string,
    payload: { code: string; state: string }
  ): Promise<IamSingleResponse<IamNativeTokenSet>> =>
    httpPostSingle(IAM_API_ENDPOINTS.SSO_OIDC_CALLBACK(providerId), payload, {
      ...IDENTITY_REQUEST_OPTIONS,
      cache: 'no-store',
      credentials: 'omit',
      skipAuthHooks: true,
    }),
};

function getPresenceRequestOptions() {
  const accessToken = useAuthStore.getState().accessToken;
  if (!accessToken) {
    throw {
      status: 401,
      code: 'UNAUTHENTICATED',
      message: 'An access token is required for presence operations.',
    } satisfies ApiError;
  }

  return {
    ...IDENTITY_REQUEST_OPTIONS,
    credentials: 'omit' as const,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  };
}
