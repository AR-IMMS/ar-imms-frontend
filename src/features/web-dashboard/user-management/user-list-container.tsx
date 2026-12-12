'use client';

import { useCallback, useMemo, useState } from 'react';
import type { IamListUsersParams } from '@/types/iam';
import {
  useRolesQuery,
  useUsersQuery,
} from '@/hooks/identity/use-identity-queries';
import UserListFilters, {
  type UserListFilterState,
} from './components/user-list-filters';
import UserListView from './user-list-view';
import { getIamErrorMessage } from './lib/api-error';
import {
  EMPTY_USER_DIRECTORY_ENTRIES,
  USER_LIST_PAGE_SIZE,
  USER_LIST_REFETCH_INTERVAL_MS,
} from './lib/constant';

const INITIAL_FILTER_STATE: UserListFilterState = {
  params: {},
  status: 'ready',
};

export default function UserListContainer() {
  const [filterState, setFilterState] =
    useState<UserListFilterState>(INITIAL_FILTER_STATE);
  const [cursor, setCursor] = useState<string | undefined>();
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const rolesQuery = useRolesQuery();
  const params: IamListUsersParams = useMemo(
    () => ({
      page_size: USER_LIST_PAGE_SIZE,
      ...filterState.params,
      ...(cursor ? { cursor } : {}),
    }),
    [cursor, filterState.params]
  );
  const canQueryUsers = filterState.status === 'ready';
  const usersQuery = useUsersQuery(params, canQueryUsers, {
    refetchInterval: USER_LIST_REFETCH_INTERVAL_MS,
  });
  const users = usersQuery.data?.data ?? EMPTY_USER_DIRECTORY_ENTRIES;
  const selectedUser = users.find((user) => user.id === selectedUserId) ?? null;

  const handleFiltersChange = useCallback((nextState: UserListFilterState) => {
    setFilterState(nextState);
    setCursor(undefined);
    setCursorHistory([]);
    setSelectedUserId(null);
  }, []);

  const handleNextPage = useCallback(() => {
    const nextCursor = usersQuery.data?.pagination.next_cursor;
    if (!nextCursor) {
      return;
    }

    setCursorHistory((history) => [...history, cursor ?? '']);
    setCursor(nextCursor);
    setSelectedUserId(null);
  }, [cursor, usersQuery.data?.pagination.next_cursor]);

  const handlePreviousPage = useCallback(() => {
    const previousCursor = cursorHistory.at(-1);
    setCursorHistory((history) => history.slice(0, -1));
    setCursor(previousCursor || undefined);
    setSelectedUserId(null);
  }, [cursorHistory]);

  return (
    <>
      <UserListFilters
        roleOptions={rolesQuery.data ?? []}
        onFiltersChange={handleFiltersChange}
      />
      {rolesQuery.isError ? (
        <p role="alert" className="text-xs text-critical">
          {getIamErrorMessage(rolesQuery.error, 'Unable to load roles.')}
        </p>
      ) : null}
      <UserListView
        users={users}
        selectedUser={selectedUser}
        searchStatus={filterState.status}
        isLoading={usersQuery.isLoading || usersQuery.isPlaceholderData}
        isError={usersQuery.isError}
        error={usersQuery.error}
        isFetching={usersQuery.isFetching}
        hasPrevious={cursorHistory.length > 0}
        nextCursor={usersQuery.data?.pagination.next_cursor}
        canQueryUsers={canQueryUsers}
        onNextPage={handleNextPage}
        onPreviousPage={handlePreviousPage}
        onSelectUser={setSelectedUserId}
      />
    </>
  );
}
