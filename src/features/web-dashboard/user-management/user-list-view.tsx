'use client';

import { ChevronRight } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import type { IamRoleCode, IamUser, IamUserStatus } from '@/types/iam';
import CopyableUserId from '@/components/common/copyable-user-id';
import UserDetailPanel from './user-detail-panel';
import { ROLE_COLORS } from './lib/constant';
import type { IamListUsersParams } from '@/types/iam';
import { getIamErrorMessage } from './lib/api-error';
import {
  useRolesQuery,
  useUsersQuery,
} from '@/hooks/identity/use-identity-queries';
import UserListFilters from './components/user-list-filters';
import { Avatar } from '@/components/common/avatar';
import { formatIamCode } from './lib/utils';

type RoleFilter = IamRoleCode | 'ALL';
type StatusFilter = IamUserStatus | 'ALL';
type MenuKey = 'role' | 'status' | null;

const EMPTY_USERS: IamUser[] = [];

export default function UserListView() {
  const [search, setSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<RoleFilter>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>('ALL');
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [cursor, setCursor] = useState<string | undefined>();
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);

  const deferredSearch = useDeferredValue(search.trim().toLowerCase());
  const params: IamListUsersParams = useMemo(
    () => ({
      page_size: 20,
      ...(cursor ? { cursor } : {}),
    }),
    [cursor]
  );

  const rolesQuery = useRolesQuery();
  const usersQuery = useUsersQuery(params);
  const roles = rolesQuery.data ?? [];
  const pageUsers = usersQuery.data?.data ?? EMPTY_USERS;

  const users = useMemo(
    () =>
      pageUsers.filter((user) => {
        if (
          deferredSearch &&
          ![user.username, user.display_name, user.email, user.id]
            .filter((value): value is string => typeof value === 'string')
            .some((value) => value.toLowerCase().includes(deferredSearch))
        ) {
          return false;
        }
        if (selectedRole !== 'ALL' && user.role !== selectedRole) {
          return false;
        }
        if (selectedStatus !== 'ALL' && user.status !== selectedStatus) {
          return false;
        }
        return true;
      }),
    [deferredSearch, pageUsers, selectedRole, selectedStatus]
  );

  function resetPagination() {
    setCursor(undefined);
    setCursorHistory([]);
    setSelectedUserId(null);
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    resetPagination();
  }

  function selectRoleFilter(roleCode: RoleFilter) {
    setSelectedRole(roleCode);
    resetPagination();
    setOpenMenu(null);
  }

  function selectStatusFilter(status: StatusFilter) {
    setSelectedStatus(status);
    resetPagination();
    setOpenMenu(null);
  }

  const selectedRoleLabel =
    selectedRole === 'ALL' ? 'All' : formatIamCode(selectedRole);
  const selectedUser =
    pageUsers.find((user) => user.id === selectedUserId) ?? null;

  return (
    <>
      <UserListFilters
        search={search}
        onSearchChange={handleSearchChange}
        roleOptions={roles}
        selectedRole={selectedRole}
        selectedRoleLabel={selectedRoleLabel}
        selectedStatus={selectedStatus}
        onSelectRole={selectRoleFilter}
        onSelectStatus={selectStatusFilter}
        openMenu={openMenu}
        setOpenMenu={setOpenMenu}
      />
      {rolesQuery.isError ? (
        <p role="alert" className="text-xs text-critical">
          {getIamErrorMessage(rolesQuery.error, 'Unable to load roles.')}
        </p>
      ) : null}

      <div className="panel flex flex-col overflow-hidden">
        <div className="grid grid-cols-12 border-b border-border bg-surface-1/50 light:bg-accent px-4 py-3 shrink-0">
          <div className="col-span-2 label-mono text-[10px]">Username</div>
          <div className="col-span-2 label-mono text-[10px]">Display Name</div>
          <div className="col-span-1 label-mono text-[10px]">User ID</div>
          <div className="col-span-2 label-mono text-[10px] text-center">
            Role
          </div>
          <div className="col-span-2 label-mono text-[10px] text-center">
            Status
          </div>
          <div className="col-span-2 label-mono text-[10px] text-center">
            Must Change Password
          </div>
          <div className="col-span-1 text-right label-mono text-[10px]">
            Actions
          </div>
        </div>

        <div className="h-[600px] overflow-y-auto min-h-[300px] divide-y divide-border/40">
          {usersQuery.isLoading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-lg border border-border/60 bg-surface-1/40"
                />
              ))}
            </div>
          ) : usersQuery.isError ? (
            <div className="p-6 text-sm text-center text-muted-foreground">
              {getIamErrorMessage(
                usersQuery.error,
                'Unable to load users. Check your access and try again.'
              )}
            </div>
          ) : users.length === 0 ? (
            <div className="p-6 text-sm text-center text-muted-foreground">
              No users on this page match the current filters.
            </div>
          ) : (
            users.map((user: IamUser) => (
              <div
                key={user.id}
                className="group grid w-full grid-cols-12 items-center border-b border-border/60 px-4 py-3 text-left transition light:bg-muted hover:bg-cyan/4 light:hover:bg-white"
              >
                <button
                  type="button"
                  onClick={() => setSelectedUserId(user.id)}
                  className="col-span-2 flex min-w-0 items-center gap-3 text-left"
                >
                  <Avatar
                    fullName={user.display_name || user.username}
                    variant="square"
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="truncate font-mono text-sm text-foreground">
                      {user.username}
                    </div>
                    <div className="truncate font-mono text-[11px] text-muted-foreground">
                      {user.email}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedUserId(user.id)}
                  className="col-span-2 truncate text-left text-sm text-foreground"
                >
                  {user.display_name || 'N/A'}
                </button>

                <div className="col-span-1 min-w-0">
                  <CopyableUserId value={user.id} />
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedUserId(user.id)}
                  className="col-span-2 flex justify-center"
                >
                  <span
                    className={`label-mono rounded border px-2 py-1 text-[10px] ${ROLE_COLORS[user.role]}`}
                  >
                    {formatIamCode(user.role)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedUserId(user.id)}
                  className={`col-span-2 font-mono text-xs text-center light:font-bold ${
                    user.status === 'ACTIVE' ? 'text-neon-green' : 'text-amber'
                  }`}
                >
                  {user.status}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedUserId(user.id)}
                  className={`col-span-2 font-mono text-xs text-center light:font-bold ${
                    user.must_change_password
                      ? 'text-amber'
                      : 'text-muted-foreground'
                  }`}
                >
                  {user.must_change_password ? 'YES' : 'NO'}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedUserId(user.id)}
                  aria-label={`View details for ${user.display_name || user.username}`}
                  className="col-span-1 flex justify-end"
                >
                  <ChevronRight className="size-4 text-muted-foreground group-hover:text-cyan-ice" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded border border-border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={cursorHistory.length === 0 || usersQuery.isFetching}
            onClick={() => {
              const previousCursor = cursorHistory.at(-1);
              setSelectedUserId(null);
              setCursorHistory((history) => history.slice(0, -1));
              setCursor(previousCursor || undefined);
            }}
          >
            Previous
          </button>
          <button
            type="button"
            className="rounded border border-border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={
              usersQuery.isFetching ||
              usersQuery.data?.pagination.next_cursor === null
            }
            onClick={() => {
              const nextCursor = usersQuery.data?.pagination.next_cursor;
              if (!nextCursor) {
                return;
              }
              setSelectedUserId(null);
              setCursorHistory((history) => [...history, cursor ?? '']);
              setCursor(nextCursor);
            }}
          >
            Next
          </button>
        </div>
      </div>

      {selectedUser ? (
        <UserDetailPanel
          user={selectedUser}
          onClose={() => setSelectedUserId(null)}
        />
      ) : null}
    </>
  );
}
