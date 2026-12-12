'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import type {
  IamListUsersParams,
  IamPresenceStatus,
  IamRoleCatalogEntry,
  IamRoleCode,
  IamUserStatus,
} from '@/types/iam';
import {
  USER_LIST_SEARCH_DEBOUNCE_MS,
  USER_LIST_SEARCH_HINTS,
  USER_LIST_SEARCH_MAX_LENGTH,
  USER_LIST_SEARCH_MIN_LENGTH,
  USER_PRESENCE_FILTER_OPTIONS,
  USER_STATUS_FILTER_OPTIONS,
} from '../lib/constant';
import { formatIamCode } from '../lib/utils';

type MenuKey = 'role' | 'status' | 'presence' | null;
type UserListFilterParams = Pick<
  IamListUsersParams,
  'search' | 'role' | 'status' | 'presence_status'
>;
export type UserListFilterStatus =
  'ready' | 'debouncing' | 'too-short' | 'too-long';

export type UserListFilterState = {
  params: UserListFilterParams;
  status: UserListFilterStatus;
};

type UserListFiltersProps = {
  roleOptions: Pick<IamRoleCatalogEntry, 'code'>[];
  onFiltersChange: (_state: UserListFilterState) => void;
};

export default function UserListFilters({
  roleOptions,
  onFiltersChange,
}: UserListFiltersProps) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<IamRoleCode | 'ALL'>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<IamUserStatus | 'ALL'>(
    'ALL'
  );
  const [selectedPresence, setSelectedPresence] = useState<
    IamPresenceStatus | 'ALL'
  >('ALL');
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  const normalizedSearch = search.trim();
  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setDebouncedSearch(normalizedSearch),
      USER_LIST_SEARCH_DEBOUNCE_MS
    );
    return () => window.clearTimeout(timeoutId);
  }, [normalizedSearch]);

  const searchTooShort =
    normalizedSearch.length > 0 &&
    normalizedSearch.length < USER_LIST_SEARCH_MIN_LENGTH;
  const searchTooLong = normalizedSearch.length > USER_LIST_SEARCH_MAX_LENGTH;
  const searchDebouncing = normalizedSearch !== debouncedSearch;
  const status: UserListFilterStatus = searchTooShort
    ? 'too-short'
    : searchTooLong
      ? 'too-long'
      : searchDebouncing
        ? 'debouncing'
        : 'ready';
  const filters: UserListFilterParams = useMemo(
    () => ({
      ...(debouncedSearch.length >= USER_LIST_SEARCH_MIN_LENGTH &&
      debouncedSearch.length <= USER_LIST_SEARCH_MAX_LENGTH
        ? { search: debouncedSearch }
        : {}),
      ...(selectedRole !== 'ALL' ? { role: selectedRole } : {}),
      ...(selectedStatus !== 'ALL' ? { status: selectedStatus } : {}),
      ...(selectedPresence !== 'ALL'
        ? { presence_status: selectedPresence }
        : {}),
    }),
    [debouncedSearch, selectedPresence, selectedRole, selectedStatus]
  );

  useEffect(() => {
    onFiltersChange({ params: filters, status });
  }, [filters, onFiltersChange, status]);

  function selectRole(role: IamRoleCode | 'ALL') {
    setSelectedRole(role);
    setOpenMenu(null);
  }

  function selectStatus(userStatus: IamUserStatus | 'ALL') {
    setSelectedStatus(userStatus);
    setOpenMenu(null);
  }

  function selectPresence(presence: IamPresenceStatus | 'ALL') {
    setSelectedPresence(presence);
    setOpenMenu(null);
  }

  const selectedRoleLabel =
    selectedRole === 'ALL' ? 'All' : formatIamCode(selectedRole);
  const selectedStatusLabel = selectedStatus === 'ALL' ? 'All' : selectedStatus;
  const selectedPresenceLabel =
    selectedPresence === 'ALL' ? 'All' : formatIamCode(selectedPresence);
  const searchHint =
    status === 'ready'
      ? undefined
      : USER_LIST_SEARCH_HINTS[
          status === 'too-short'
            ? 'tooShort'
            : status === 'too-long'
              ? 'tooLong'
              : 'debouncing'
        ];

  const hasActiveFilters =
    selectedRole !== 'ALL' ||
    selectedStatus !== 'ALL' ||
    selectedPresence !== 'ALL';

  return (
    <div
      ref={containerRef}
      className="space-y-3 rounded-lg border border-border bg-surface-1 p-4"
    >
      <div className="flex flex-wrap items-start gap-2.5">
        <div className="min-w-60 flex-1">
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-border bg-surface-2 px-3 focus-within:ring-2 focus-within:ring-ring">
            <Search
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              maxLength={USER_LIST_SEARCH_MAX_LENGTH}
              autoComplete="off"
              spellCheck={false}
              aria-label="Search users by username or email"
              placeholder="Search by username or email…"
              className="w-full min-w-0 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </label>
          {searchHint ? (
            <p className="mt-1.5 px-1 text-xs text-muted-foreground">
              {searchHint}
            </p>
          ) : null}
        </div>

        <div className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={openMenu === 'role'}
            onClick={() => setOpenMenu(openMenu === 'role' ? null : 'role')}
            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              selectedRole !== 'ALL'
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-border bg-surface-1 text-muted-foreground hover:border-primary/40 hover:bg-surface-2 hover:text-foreground'
            }`}
          >
            <span className="text-muted-foreground">Role:</span>
            <span className="text-foreground">{selectedRoleLabel}</span>
            <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
          </button>

          {openMenu === 'role' ? (
            <div className="absolute left-0 top-full z-20 mt-1.5 min-w-44 overflow-hidden rounded-lg border border-border bg-popover shadow-md">
              <button
                type="button"
                onClick={() => selectRole('ALL')}
                className={`flex w-full cursor-pointer items-center justify-between border-b border-border px-3 py-2 text-left text-xs transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                  selectedRole === 'ALL'
                    ? 'font-semibold text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>All Roles</span>
              </button>
              <div className="custom-scrollbar max-h-56 overflow-y-auto py-1">
                {roleOptions.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-muted-foreground">
                    No roles available.
                  </div>
                ) : (
                  roleOptions.map((role) => {
                    const isSelected = selectedRole === role.code;

                    return (
                      <button
                        key={role.code}
                        type="button"
                        onClick={() => selectRole(role.code)}
                        className={`flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                          isSelected
                            ? 'bg-primary/10 font-semibold text-primary'
                            : 'text-popover-foreground hover:bg-surface-2'
                        }`}
                      >
                        <span>{formatIamCode(role.code)}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={openMenu === 'status'}
            onClick={() => setOpenMenu(openMenu === 'status' ? null : 'status')}
            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              selectedStatus !== 'ALL'
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-border bg-surface-1 text-muted-foreground hover:border-primary/40 hover:bg-surface-2 hover:text-foreground'
            }`}
          >
            <span className="text-muted-foreground">Status:</span>
            <span className="text-foreground">{selectedStatusLabel}</span>
            <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
          </button>

          {openMenu === 'status' ? (
            <div className="absolute left-0 top-full z-20 mt-1.5 min-w-44 overflow-hidden rounded-lg border border-border bg-popover shadow-md">
              <button
                type="button"
                onClick={() => selectStatus('ALL')}
                className={`flex w-full cursor-pointer items-center justify-between border-b border-border px-3 py-2 text-left text-xs transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                  selectedStatus === 'ALL'
                    ? 'font-semibold text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>All Statuses</span>
              </button>
              <div className="py-1">
                {USER_STATUS_FILTER_OPTIONS.map((userStatus) => {
                  const isSelected = selectedStatus === userStatus;

                  return (
                    <button
                      key={userStatus}
                      type="button"
                      onClick={() => selectStatus(userStatus)}
                      className={`flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                        isSelected
                          ? 'bg-primary/10 font-semibold text-primary'
                          : 'text-popover-foreground hover:bg-surface-2'
                      }`}
                    >
                      <span>
                        {userStatus.charAt(0).toUpperCase() +
                          userStatus.slice(1).toLowerCase()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={openMenu === 'presence'}
            onClick={() =>
              setOpenMenu(openMenu === 'presence' ? null : 'presence')
            }
            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              selectedPresence !== 'ALL'
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-border bg-surface-1 text-muted-foreground hover:border-primary/40 hover:bg-surface-2 hover:text-foreground'
            }`}
          >
            <span className="text-muted-foreground">Presence:</span>
            <span className="text-foreground">{selectedPresenceLabel}</span>
            <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
          </button>

          {openMenu === 'presence' ? (
            <div className="absolute left-0 top-full z-20 mt-1.5 min-w-44 overflow-hidden rounded-lg border border-border bg-popover shadow-md">
              <button
                type="button"
                onClick={() => selectPresence('ALL')}
                className={`flex w-full cursor-pointer items-center justify-between border-b border-border px-3 py-2 text-left text-xs transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                  selectedPresence === 'ALL'
                    ? 'font-semibold text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>All Presence</span>
              </button>
              <div className="py-1">
                {USER_PRESENCE_FILTER_OPTIONS.map((presence) => {
                  const isSelected = selectedPresence === presence;

                  return (
                    <button
                      key={presence}
                      type="button"
                      onClick={() => selectPresence(presence)}
                      className={`flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                        isSelected
                          ? 'bg-primary/10 font-semibold text-primary'
                          : 'text-popover-foreground hover:bg-surface-2'
                      }`}
                    >
                      <span>{formatIamCode(presence)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {hasActiveFilters ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          {selectedRole !== 'ALL' ? (
            <button
              type="button"
              onClick={() => selectRole('ALL')}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-primary/35 bg-primary/10 px-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>Role: {selectedRoleLabel}</span>
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}

          {selectedStatus !== 'ALL' ? (
            <button
              type="button"
              onClick={() => selectStatus('ALL')}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-primary/35 bg-primary/10 px-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>
                Status:{' '}
                {selectedStatusLabel.charAt(0).toUpperCase() +
                  selectedStatusLabel.slice(1).toLowerCase()}
              </span>
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}

          {selectedPresence !== 'ALL' ? (
            <button
              type="button"
              onClick={() => selectPresence('ALL')}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-primary/35 bg-primary/10 px-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>Presence: {selectedPresenceLabel}</span>
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
