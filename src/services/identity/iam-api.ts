import type { ApiError, ListResponse } from '@/types/api';
import type {
  IamBrowserLoginResult,
  IamBrowserSessionResult,
  IamChangePasswordRequest,
  IamChangePasswordResult,
  IamCreateUserRequest,
  IamCreatedUser,
  IamCurrentPrincipal,
  IamListResponse,
  IamListUsersParams,
  IamPermissionCatalogEntry,
  IamPresencePreferenceResult,
  IamReplacePermissionsRequest,
  IamReplaceRoleRequest,
  IamRevokeSessionsResult,
  IamRoleCatalogEntry,
  IamSetUserStatusRequest,
  IamSingleResponse,
  IamTemporaryCredentialResult,
  IamUpdatePresencePreferenceRequest,
  IamUpdateUserProfileRequest,
  IamUser,
  IamLoginRequest,
} from '@/types/iam';
import { IAM_API_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import { httpGetList } from '@/lib/http/http-methods';
import {
  httpResponse,
  type ExtendedHttpOptions,
  type HttpResponse,
} from '@/lib/http/http-wrapper';
import buildQueryString from '@/lib/utils/buildQueryString';

const IDENTITY_SERVICE = 'identity';

type IamRequestOptions = Omit<ExtendedHttpOptions, 'service'>;

export const iamApi = {
  loginBrowser: (
    payload: IamLoginRequest
  ): Promise<IamSingleResponse<IamBrowserLoginResult>> =>
    postSingle(IAM_API_ENDPOINTS.BROWSER_LOGIN, payload, {
      cache: 'no-store',
      credentials: 'include',
      skipAuthHooks: true,
    }),

  refreshBrowserSession: (
    csrfToken: string
  ): Promise<IamSingleResponse<IamBrowserSessionResult>> =>
    postSingle(
      IAM_API_ENDPOINTS.BROWSER_REFRESH,
      undefined,
      browserSessionOptions(csrfToken)
    ),

  logoutBrowserSession: (csrfToken: string): Promise<void> =>
    expectNoContent(
      IAM_API_ENDPOINTS.BROWSER_LOGOUT,
      browserSessionOptions(csrfToken)
    ),

  getCurrentPrincipal: (): Promise<IamSingleResponse<IamCurrentPrincipal>> =>
    getSingle(IAM_API_ENDPOINTS.CURRENT_PRINCIPAL),

  renewPresence: (): Promise<void> =>
    expectNoContent(IAM_API_ENDPOINTS.PRESENCE_HEARTBEAT, {
      method: 'POST',
    }),

  updatePresencePreference: (
    payload: IamUpdatePresencePreferenceRequest
  ): Promise<IamSingleResponse<IamPresencePreferenceResult>> =>
    putSingle(IAM_API_ENDPOINTS.PRESENCE_PREFERENCE, payload),

  changePassword: (
    payload: IamChangePasswordRequest
  ): Promise<IamSingleResponse<IamChangePasswordResult>> =>
    postSingle(IAM_API_ENDPOINTS.CHANGE_PASSWORD, payload, {
      cache: 'no-store',
    }),

  listUsers: async (
    params: IamListUsersParams = {}
  ): Promise<IamListResponse<IamUser>> => {
    const response = await httpGetList<IamUser>(
      `${IAM_API_ENDPOINTS.USERS}${buildQueryString(params)}`,
      { service: IDENTITY_SERVICE }
    );
    return requireIamListResponse(response);
  },

  getUser: (userId: string): Promise<IamSingleResponse<IamUser>> =>
    getSingle(IAM_API_ENDPOINTS.USER_BY_ID(userId)),

  createUser: (
    payload: IamCreateUserRequest
  ): Promise<IamSingleResponse<IamCreatedUser>> =>
    postSingle(IAM_API_ENDPOINTS.USERS, payload, { cache: 'no-store' }),

  updateUserProfile: (
    userId: string,
    payload: IamUpdateUserProfileRequest
  ): Promise<IamSingleResponse<IamUser>> =>
    patchSingle(IAM_API_ENDPOINTS.USER_BY_ID(userId), payload),

  replaceUserRole: (
    userId: string,
    payload: IamReplaceRoleRequest
  ): Promise<IamSingleResponse<IamUser>> =>
    putSingle(IAM_API_ENDPOINTS.USER_ROLE(userId), payload),

  replaceUserPermissions: (
    userId: string,
    payload: IamReplacePermissionsRequest
  ): Promise<IamSingleResponse<IamUser>> =>
    putSingle(IAM_API_ENDPOINTS.USER_ADDITIONAL_PERMISSIONS(userId), payload),

  setUserStatus: (
    userId: string,
    payload: IamSetUserStatusRequest
  ): Promise<IamSingleResponse<IamUser>> =>
    putSingle(IAM_API_ENDPOINTS.USER_STATUS(userId), payload),

  resetUserPassword: (
    userId: string
  ): Promise<IamSingleResponse<IamTemporaryCredentialResult>> =>
    postSingle(IAM_API_ENDPOINTS.USER_RESET_PASSWORD(userId), undefined, {
      cache: 'no-store',
    }),

  revokeUserSessions: (
    userId: string
  ): Promise<IamSingleResponse<IamRevokeSessionsResult>> =>
    postSingle(IAM_API_ENDPOINTS.USER_REVOKE_SESSIONS(userId), undefined),

  listRoles: (): Promise<IamSingleResponse<IamRoleCatalogEntry[]>> =>
    getSingle(IAM_API_ENDPOINTS.ROLES),

  listPermissions: (): Promise<
    IamSingleResponse<IamPermissionCatalogEntry[]>
  > => getSingle(IAM_API_ENDPOINTS.PERMISSIONS),
};

function browserSessionOptions(csrfToken: string): IamRequestOptions {
  return {
    cache: 'no-store',
    credentials: 'include',
    headers: { 'X-CSRF-Token': csrfToken },
    skipAuthHooks: true,
  };
}

function getSingle<T>(
  url: string,
  options: IamRequestOptions = {}
): Promise<IamSingleResponse<T>> {
  return requestSingle(url, { ...options, method: 'GET' });
}

function postSingle<T>(
  url: string,
  body: unknown,
  options: IamRequestOptions = {}
): Promise<IamSingleResponse<T>> {
  return requestSingle(url, {
    ...options,
    method: 'POST',
    ...(body === undefined ? {} : { json: body }),
  });
}

function putSingle<T>(
  url: string,
  body: unknown,
  options: IamRequestOptions = {}
): Promise<IamSingleResponse<T>> {
  return requestSingle(url, { ...options, method: 'PUT', json: body });
}

function patchSingle<T>(
  url: string,
  body: unknown,
  options: IamRequestOptions = {}
): Promise<IamSingleResponse<T>> {
  return requestSingle(url, { ...options, method: 'PATCH', json: body });
}

async function requestSingle<T>(
  url: string,
  options: IamRequestOptions
): Promise<IamSingleResponse<T>> {
  const response = await httpResponse<T>(url, {
    ...options,
    service: IDENTITY_SERVICE,
  });
  if (!response || isListResponse(response)) {
    throw invalidIamResponse();
  }

  if (!isMetaResponse(response.meta)) {
    throw invalidIamResponse();
  }

  return {
    data: response.data,
    meta: response.meta,
  };
}

async function expectNoContent(
  url: string,
  options: IamRequestOptions
): Promise<void> {
  const response = await httpResponse<never>(url, {
    ...options,
    service: IDENTITY_SERVICE,
  });
  if (response !== null) {
    throw invalidIamResponse();
  }
}

function requireIamListResponse<T>(
  response: ListResponse<T>
): IamListResponse<T> {
  if (
    !isMetaResponse(response.meta) ||
    !isCursorPagination(response.pagination)
  ) {
    throw invalidIamResponse();
  }

  return {
    data: response.data,
    meta: response.meta,
    pagination: response.pagination,
  };
}

function isListResponse<T>(
  response: HttpResponse<T>
): response is ListResponse<T> {
  return 'pagination' in response;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isMetaResponse(
  value: unknown
): value is IamSingleResponse<unknown>['meta'] {
  return (
    isRecord(value) &&
    typeof value.request_id === 'string' &&
    value.request_id.length > 0 &&
    (value.trace_id === undefined ||
      (typeof value.trace_id === 'string' &&
        /^[0-9a-f]{32}$/.test(value.trace_id)))
  );
}

function isCursorPagination(
  value: unknown
): value is IamListResponse<unknown>['pagination'] {
  return (
    isRecord(value) &&
    value.type === 'cursor' &&
    (typeof value.next_cursor === 'string' || value.next_cursor === null)
  );
}

function invalidIamResponse(): ApiError {
  return {
    status: 502,
    code: 'INVALID_RESPONSE',
    message: 'The IAM API response does not match its OpenAPI contract.',
  };
}
