'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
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

  return (
    <div className="panel light:bg-accent space-y-4 p-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-65 flex-1">
          <label className="flex h-9 min-w-65 flex-1 items-center gap-2 rounded-md border border-cyan/15 bg-surface-1 px-3 light:bg-muted">
            <Search className="size-3.5 text-muted-foreground" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              maxLength={USER_LIST_SEARCH_MAX_LENGTH}
              aria-label="Search users by username or email"
              placeholder="Search by username or email"
              className="flex-1 bg-transparent font-mono text-xs text-foreground outline-none placeholder:text-muted-foreground/70"
            />
          </label>
          {searchHint ? (
            <p className="mt-1 px-3 text-[10px] text-muted-foreground">
              {searchHint}
            </p>
          ) : null}
        </div>

        <div className="relative">
          <button
            type="button"
            aria-expanded={openMenu === 'role'}
            onClick={() => setOpenMenu(openMenu === 'role' ? null : 'role')}
            className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs transition ${
              selectedRole !== 'ALL'
                ? 'border-cyan/40 bg-cyan/10 light:bg-primary/75 hover:light:bg-primary/85'
                : 'border-border bg-surface-1 text-muted-foreground hover:border-cyan/30 hover:light:border-muted-foreground/50 hover:light:bg-surface-1/85'
            }`}
          >
            <span
              className={`label-mono text-[10px] ${selectedRole !== 'ALL' ? ' light:text-white' : ''}`}
            >
              Role
            </span>
            <span className="label-mono text-[10px] light:text-white">
              {selectedRoleLabel}
            </span>
            <span
              className={`label-mono text-[10px] ${selectedRole !== 'ALL' ? ' light:text-white' : ''}`}
            >
              ▾
            </span>
          </button>

          {openMenu === 'role' ? (
            <div className="absolute left-0 top-full z-20 mt-2 w-30 overflow-hidden rounded-lg border border-cyan/30 bg-surface-2 shadow-[0_18px_40px_rgba(0,0,0,0.35)] light:bg-muted">
              <button
                type="button"
                onClick={() => selectRole('ALL')}
                className="flex w-full items-center justify-between border-b border-border/60 px-3 py-2 text-left text-muted-foreground transition hover:bg-white/5"
              >
                <span className="label-mono">All Roles</span>
              </button>
              <div className="max-h-56 overflow-auto py-1">
                {roleOptions.length === 0 ? (
                  <div className="px-3 py-2 text-[11px] text-muted-foreground">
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
                        className={`flex w-full items-center justify-between px-3 py-2 text-left transition ${
                          isSelected
                            ? 'bg-cyan/10 text-cyan-ice'
                            : 'text-foreground hover:bg-white/5'
                        }`}
                      >
                        <span className="label-mono">
                          {role.code.replace(/_/g, ' ')}
                        </span>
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
            aria-expanded={openMenu === 'status'}
            onClick={() => setOpenMenu(openMenu === 'status' ? null : 'status')}
            className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs transition ${
              selectedStatus !== 'ALL'
                ? 'border-cyan/40 bg-cyan/10 light:bg-primary/75 hover:light:bg-primary/85'
                : 'border-border bg-surface-1 text-muted-foreground hover:border-cyan/30 hover:light:border-muted-foreground/50 hover:light:bg-surface-1/85'
            }`}
          >
            <span
              className={`label-mono text-[10px] ${selectedStatus !== 'ALL' ? ' light:text-white' : ''}`}
            >
              Status
            </span>
            <span
              className={`label-mono text-[10px] ${selectedStatus !== 'ALL' ? ' light:text-white' : ''}`}
            >
              {selectedStatusLabel}
            </span>
            <span
              className={`label-mono text-[10px] ${selectedStatus !== 'ALL' ? ' light:text-white' : ''}`}
            >
              ▾
            </span>
          </button>

          {openMenu === 'status' ? (
            <div className="absolute left-0 top-full z-20 mt-2 w-35 overflow-hidden rounded-lg border border-cyan/30 bg-surface-2 shadow-[0_18px_40px_rgba(0,0,0,0.35)] light:bg-muted">
              <button
                type="button"
                onClick={() => selectStatus('ALL')}
                className="flex w-full items-center justify-between border-b border-border/60 px-3 py-2 text-left text-[11px] text-muted-foreground transition hover:bg-white/5 hover:text-foreground"
              >
                <span className="label-mono">All Statuses</span>
              </button>
              <div className="py-1">
                {USER_STATUS_FILTER_OPTIONS.map((userStatus) => {
                  const isSelected = selectedStatus === userStatus;

                  return (
                    <button
                      key={userStatus}
                      type="button"
                      onClick={() => selectStatus(userStatus)}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left text-[11px] transition ${
                        isSelected
                          ? 'bg-cyan/10 text-cyan-ice'
                          : 'text-foreground hover:bg-white/5'
                      }`}
                    >
                      <span className="label-mono">{userStatus}</span>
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
            aria-expanded={openMenu === 'presence'}
            onClick={() =>
              setOpenMenu(openMenu === 'presence' ? null : 'presence')
            }
            className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs transition ${
              selectedPresence !== 'ALL'
                ? 'border-cyan/40 bg-cyan/10 light:bg-primary/75 hover:light:bg-primary/85'
                : 'border-border bg-surface-1 text-muted-foreground hover:border-cyan/30 hover:light:border-muted-foreground/50 hover:light:bg-surface-1/85'
            }`}
          >
            <span
              className={`label-mono text-[10px] ${selectedPresence !== 'ALL' ? ' light:text-white' : ''}`}
            >
              Presence
            </span>
            <span
              className={`label-mono text-[10px] ${selectedPresence !== 'ALL' ? ' light:text-white' : ''}`}
            >
              {selectedPresenceLabel}
            </span>
            <span
              className={`label-mono text-[10px] ${selectedPresence !== 'ALL' ? ' light:text-white' : ''}`}
            >
              ▾
            </span>
          </button>

          {openMenu === 'presence' ? (
            <div className="absolute left-0 top-full z-20 mt-2 w-35 overflow-hidden rounded-lg border border-cyan/30 bg-surface-2 shadow-[0_18px_40px_rgba(0,0,0,0.35)] light:bg-muted">
              <button
                type="button"
                onClick={() => selectPresence('ALL')}
                className="flex w-full items-center justify-between border-b border-border/60 px-3 py-2 text-left text-[11px] text-muted-foreground transition hover:bg-white/5 hover:text-foreground"
              >
                <span className="label-mono">All Presence</span>
              </button>
              <div className="py-1">
                {USER_PRESENCE_FILTER_OPTIONS.map((presence) => {
                  const isSelected = selectedPresence === presence;

                  return (
                    <button
                      key={presence}
                      type="button"
                      onClick={() => selectPresence(presence)}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left text-[11px] transition ${
                        isSelected
                          ? 'bg-cyan/10 text-cyan-ice'
                          : 'text-foreground hover:bg-white/5'
                      }`}
                    >
                      <span className="label-mono">
                        {formatIamCode(presence)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {selectedRole !== 'ALL' ? (
          <button
            type="button"
            onClick={() => selectRole('ALL')}
            className="inline-flex items-center gap-2 rounded-md border border-cyan/30 bg-cyan/10 px-3 py-1.5 text-[10px] text-cyan-ice transition hover:border-cyan/50 hover:light:border-muted-foreground light:bg-primary/75 hover:light:bg-primary/85"
          >
            <span className="label-mono light:text-background">
              Role: {selectedRoleLabel}
            </span>
            <X className="size-3.5 light:text-background" />
          </button>
        ) : null}

        {selectedStatus !== 'ALL' ? (
          <button
            type="button"
            onClick={() => selectStatus('ALL')}
            className="inline-flex items-center gap-2 rounded-md border border-cyan/30 bg-cyan/10 px-3 py-1.5 text-[10px] text-cyan-ice transition hover:border-cyan/50 hover:light:border-muted-foreground light:bg-primary/75 hover:light:bg-primary/85"
          >
            <span className="label-mono light:text-background">
              Status: {selectedStatusLabel}
            </span>
            <X className="size-3.5 light:text-background" />
          </button>
        ) : null}

        {selectedPresence !== 'ALL' ? (
          <button
            type="button"
            onClick={() => selectPresence('ALL')}
            className="inline-flex items-center gap-2 rounded-md border border-cyan/30 bg-cyan/10 px-3 py-1.5 text-[10px] text-cyan-ice transition hover:border-cyan/50 hover:light:border-muted-foreground light:bg-primary/75 hover:light:bg-primary/85"
          >
            <span className="label-mono light:text-background">
              Presence: {selectedPresenceLabel}
            </span>
            <X className="size-3.5 light:text-background" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
