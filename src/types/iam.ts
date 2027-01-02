import type {
  CursorPagination,
  ListResponse,
  MetaResponse,
  SingleResponse,
} from './api';

export type IamRoleCode = 'IT_ADMIN' | 'OPERATOR' | 'TECHNICIAN';

export type IamUserStatus = 'ACTIVE' | 'INACTIVE';

export type IamPermissionCode =
  | 'user:read'
  | 'user:manage'
  | 'user:grant'
  | 'asset:read'
  | 'asset:manage'
  | 'agent:manage'
  | 'fleet:read'
  | 'fleet:enrollment:write'
  | 'fleet:config:write'
  | 'fleet:rollout:execute'
  | 'fleet:ops:execute'
  | 'fleet:policy:write'
  | 'monitoring:read'
  | 'monitoring:manage'
  | 'incident:read'
  | 'incident:investigate'
  | 'incident:manage'
  | 'ticket:read'
  | 'ticket:create'
  | 'ticket:manage'
  | 'ticket:work'
  | 'ticket:close'
  | 'maintenance:read'
  | 'maintenance:manage'
  | 'maintenance:execute'
  | 'maintenance:verify'
  | 'scheduling:read'
  | 'scheduling:manage'
  | 'scheduling:override'
  | 'audit:read';

export type IamPresenceStatus = 'ONLINE' | 'BUSY' | 'AWAY' | 'OFFLINE';

export type IamPresencePreference = 'AUTOMATIC' | 'BUSY' | 'AWAY';

export interface IamSingleResponse<T> extends SingleResponse<T> {
  meta: MetaResponse;
}

export interface IamListResponse<T> extends ListResponse<T> {
  meta: MetaResponse;
  pagination: CursorPagination;
}

export interface IamLoginRequest {
  identifier: string;
  password: string;
}

export interface IamNativeRefreshRequest {
  refresh_token: string;
}

export interface IamNativeTokenSet {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_in: number;
  refresh_expires_at: string;
  must_change_password: boolean;
}

export interface IamSsoProvider {
  id: string;
  display_name: string;
}

export interface IamSsoStartResponse {
  authorization_url: string;
  state: string;
}

export interface IamChangePasswordRequest {
  current_password?: string;
  new_password: string;
}

export interface IamChangePasswordResult {
  changed: true;
}

export interface IamCompleteAccountSetupRequest {
  token: string;
  new_password: string;
}

export interface IamCompleteAccountSetupResult {
  changed: true;
}

export interface IamResendSetupEmailResult {
  expires_at: string;
}

export interface IamUpdatePresencePreferenceRequest {
  preference: IamPresencePreference;
}

export interface IamPresencePreferenceResult {
  presence_status: IamPresenceStatus;
  presence_preference: IamPresencePreference;
}

export interface IamUser {
  id: string;
  username: string;
  email: string;
  display_name?: string | null;
  role: IamRoleCode;
  additional_permissions: IamPermissionCode[];
  effective_permissions: IamPermissionCode[];
  status: IamUserStatus;
  must_change_password: boolean;
  created_at: string;
  updated_at: string;
}

export interface IamUserDirectoryEntry extends IamUser {
  presence_status: IamPresenceStatus;
}

export interface IamCreateUserRequest {
  username: string;
  email: string;
  display_name?: string;
  role: IamRoleCode;
}

export type IamCreatedUser = Omit<IamUser, 'must_change_password'> & {
  must_change_password: true;
};

export interface IamTemporaryCredentialResult {
  temporary_password: string;
  must_change_password: true;
}

export type IamUpdateUserProfileRequest =
  | {
      username: string;
      email?: string;
      display_name?: string | null;
    }
  | {
      username?: string;
      email: string;
      display_name?: string | null;
    }
  | {
      username?: string;
      email?: string;
      display_name: string | null;
    };

export interface IamReplaceRoleRequest {
  role: IamRoleCode;
}

export interface IamReplacePermissionsRequest {
  permissions: IamPermissionCode[];
}

export interface IamSetUserStatusRequest {
  status: IamUserStatus;
}

export interface IamCurrentPrincipal {
  user_id: string;
  username: string;
  email: string;
  display_name?: string | null;
  role: IamRoleCode;
  status: IamUserStatus;
  effective_permissions: IamPermissionCode[];
  must_change_password: boolean;
  presence_status: IamPresenceStatus;
  presence_preference: IamPresencePreference;
}

export interface IamRoleCatalogEntry {
  code: IamRoleCode;
  description: string;
  permissions: IamPermissionCode[];
}

export interface IamPermissionCatalogEntry {
  code: IamPermissionCode;
  capability: string;
}

export interface IamRevokeSessionsResult {
  revoked_count: number;
}

export interface IamListUsersParams {
  page_size?: number;
  cursor?: string;
  search?: string;
  role?: IamRoleCode;
  status?: IamUserStatus;
  presence_status?: IamPresenceStatus;
}
