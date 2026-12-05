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
      <div className="panel flex flex-col overflow-hidden">
        <div className="grid shrink-0 grid-cols-12 border-b border-border bg-surface-1/50 px-4 py-3 light:bg-accent">
          <div className="col-span-2 label-mono text-[10px]">Username</div>
          <div className="col-span-2 label-mono text-[10px]">Display Name</div>
          <div className="col-span-1 label-mono text-[10px]">User ID</div>
          <div className="col-span-1 label-mono text-center text-[10px]">
            Role
          </div>
          <div className="col-span-1 label-mono text-center text-[10px]">
            Status
          </div>
          <div className="col-span-2 label-mono text-center text-[10px]">
            Presence
          </div>
          <div className="col-span-2 label-mono text-center text-[10px]">
            Must Change Password
          </div>
          <div className="col-span-1 text-right label-mono text-[10px]">
            Actions
          </div>
        </div>

        <div className="h-[600px] min-h-[300px] divide-y divide-border/40 overflow-y-auto">
          {resultMessage ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              {resultMessage}
            </div>
          ) : isError ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              {getIamErrorMessage(
                error,
                'Unable to load users. Check your access and try again.'
              )}
            </div>
          ) : isLoading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-lg border border-border/60 bg-surface-1/40"
                />
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No users match the current filters.
            </div>
          ) : (
            users.map((user) => {
              const presenceStyles =
                PRESENCE_STATUS_STYLES[user.presence_status];

              return (
                <div
                  key={user.id}
                  className="group grid w-full grid-cols-12 items-center border-b border-border/60 px-4 py-3 text-left transition hover:bg-cyan/4 light:bg-muted light:hover:bg-white"
                >
                  <button
                    type="button"
                    onClick={() => onSelectUser(user.id)}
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
                    onClick={() => onSelectUser(user.id)}
                    className="col-span-2 truncate text-left text-sm text-foreground"
                  >
                    {user.display_name || 'N/A'}
                  </button>

                  <div className="col-span-1 min-w-0">
                    <CopyableUserId value={user.id} />
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectUser(user.id)}
                    className="col-span-1 flex justify-center"
                  >
                    <span
                      className={`label-mono rounded border px-2 py-1 text-[10px] ${ROLE_COLORS[user.role]}`}
                    >
                      {formatIamCode(user.role)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectUser(user.id)}
                    className={`col-span-1 text-center font-mono text-xs light:font-bold ${
                      user.status === 'ACTIVE'
                        ? 'text-neon-green'
                        : 'text-amber'
                    }`}
                  >
                    {user.status}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectUser(user.id)}
                    className="col-span-2 flex justify-center"
                  >
                    <span
                      className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 label-mono text-[10px] ${presenceStyles.badge}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`size-1.5 rounded-full ${presenceStyles.indicator}`}
                      />
                      {formatIamCode(user.presence_status)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectUser(user.id)}
                    className={`col-span-2 text-center font-mono text-xs light:font-bold ${
                      user.must_change_password
                        ? 'text-amber'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {user.must_change_password ? 'YES' : 'NO'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectUser(user.id)}
                    aria-label={`View details for ${user.display_name || user.username}`}
                    className="col-span-1 flex justify-end"
                  >
                    <ChevronRight className="size-4 text-muted-foreground group-hover:text-cyan-ice" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 px-1 text-[11px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
        <button
          type="button"
          className="rounded border border-border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!canQueryUsers || !hasPrevious || isFetching || isLoading}
          onClick={onPreviousPage}
        >
          Previous
        </button>
        <button
          type="button"
          className="rounded border border-border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50"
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
