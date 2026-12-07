'use client';

import { ChevronRight } from 'lucide-react';
import type { IamUserDirectoryEntry } from '@/types/iam';
import CopyableUserId from '@/components/common/copyable-user-id';
import { Avatar } from '@/components/common/avatar';
import UserDetailPanel from './user-detail-panel';
import { formatIamCode } from './lib/utils';
import {
  PRESENCE_STATUS_STYLES,
  ROLE_COLORS,
  USER_LIST_RESULT_MESSAGES,
} from './lib/constant';
import type { UserListFilterStatus } from './components/user-list-filters';
import { getIamErrorMessage } from './lib/api-error';

type UserListViewProps = {
  users: IamUserDirectoryEntry[];
  selectedUser: IamUserDirectoryEntry | null;
  searchStatus: UserListFilterStatus;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  hasPrevious: boolean;
  nextCursor: string | null | undefined;
  canQueryUsers: boolean;
  onNextPage: () => void;
  onPreviousPage: () => void;
  onSelectUser: (_userId: string | null) => void;
};

export default function UserListView({
  users,
  selectedUser,
  searchStatus,
  isLoading,
  isError,
  error,
  isFetching,
  hasPrevious,
  nextCursor,
  canQueryUsers,
  onNextPage,
  onPreviousPage,
  onSelectUser,
}: UserListViewProps) {
  const resultMessage =
    searchStatus === 'too-short'
      ? USER_LIST_RESULT_MESSAGES.tooShort
      : searchStatus === 'too-long'
        ? USER_LIST_RESULT_MESSAGES.tooLong
        : searchStatus === 'debouncing'
          ? USER_LIST_RESULT_MESSAGES.debouncing
          : null;

  return (
    <>
      <div className="overflow-hidden rounded-lg border border-border bg-surface-1">
        {resultMessage ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            {resultMessage}
          </div>
        ) : isError ? (
          <div role="alert" className="p-8 text-center text-sm text-critical">
            {getIamErrorMessage(
              error,
              'Unable to load users. Check your access and try again.'
            )}
          </div>
        ) : isLoading ? (
          <div className="space-y-2.5 p-4" aria-busy="true">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-14 animate-pulse rounded-md border border-border bg-surface-2"
              />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No users match the current filters.
          </div>
        ) : (
          <div className="custom-scrollbar overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-surface-2/80 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="px-4 py-3">
                    User
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Display name
                  </th>
                  <th scope="col" className="px-3 py-3">
                    User ID
                  </th>
                  <th scope="col" className="px-3 py-3 text-center">
                    Role
                  </th>
                  <th scope="col" className="px-3 py-3 text-center">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-3 text-center">
                    Presence
                  </th>
                  <th scope="col" className="px-3 py-3 text-center">
                    Password reset
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    <span className="sr-only">Open details</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {users.map((user) => {
                  const presenceStyles =
                    PRESENCE_STATUS_STYLES[user.presence_status];
                  const isSelected = selectedUser?.id === user.id;

                  return (
                    <tr
                      key={user.id}
                      onClick={() => onSelectUser(user.id)}
                      className={`group cursor-pointer transition-colors ${
                        isSelected ? 'bg-primary/5' : 'hover:bg-surface-2/70'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            onSelectUser(user.id);
                          }}
                          className="flex min-w-0 cursor-pointer items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Avatar
                            fullName={user.display_name || user.username}
                            variant="square"
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="truncate font-mono text-sm font-medium text-foreground">
                              {user.username}
                            </div>
                            <div className="truncate font-mono text-xs text-muted-foreground">
                              {user.email}
                            </div>
                          </div>
                        </button>
                      </td>

                      <td className="max-w-44 truncate px-3 py-3 text-sm text-foreground">
                        {user.display_name || 'N/A'}
                      </td>

                      <td className="px-3 py-3">
                        <div
                          onClick={(event) => event.stopPropagation()}
                          className="inline-flex"
                        >
                          <CopyableUserId value={user.id} />
                        </div>
                      </td>

                      <td className="px-3 py-3 text-center">
                        <span
                          className={`inline-flex rounded border px-2 py-0.5 font-mono text-xs font-medium ${ROLE_COLORS[user.role]}`}
                        >
                          {formatIamCode(user.role)}
                        </span>
                      </td>

                      <td
                        className={`px-3 py-3 text-center font-mono text-xs font-semibold ${
                          user.status === 'ACTIVE'
                            ? 'text-neon-green'
                            : 'text-amber'
                        }`}
                      >
                        {user.status}
                      </td>

                      <td className="px-3 py-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-xs font-medium ${presenceStyles.badge}`}
                        >
                          <span
                            aria-hidden="true"
                            className={`size-1.5 rounded-full ${presenceStyles.indicator}`}
                          />
                          {formatIamCode(user.presence_status)}
                        </span>
                      </td>

                      <td
                        className={`px-3 py-3 text-center uppercase text-xs font-medium ${
                          user.must_change_password
                            ? 'text-amber'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {user.must_change_password ? 'Required' : 'Up to date'}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <ChevronRight
                          aria-hidden="true"
                          className={`ml-auto size-4 transition-colors ${
                            isSelected
                              ? 'text-primary'
                              : 'text-muted-foreground group-hover:text-primary'
                          }`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
          disabled={!canQueryUsers || !hasPrevious || isFetching || isLoading}
          onClick={onPreviousPage}
        >
          Previous
        </button>
        <button
          type="button"
          className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
          disabled={
            !canQueryUsers || isFetching || isLoading || isError || !nextCursor
          }
          onClick={onNextPage}
        >
          Next
        </button>
      </div>

      {selectedUser ? (
        <UserDetailPanel
          user={selectedUser}
          onClose={() => onSelectUser(null)}
        />
      ) : null}
    </>
  );
}
