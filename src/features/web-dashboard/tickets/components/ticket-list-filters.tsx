'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/auth/use-auth';
import { useTicketPriorities } from '@/hooks/tickets/use-ticket-priorities';
import { ticketAccess } from '@/lib/auth/ticket-access';
import { ticketService } from '@/services/tickets/ticket-service';
import {
  searchSchema,
  ticketStates,
  type ListTicketsParams,
  type TicketState,
} from '@/types/ticket';
import { humanStateLabel } from '../lib/ticket-ui';

interface TicketListFiltersProps {
  filters: ListTicketsParams;
  assetFilter: string;
  assetOptions: string[];
  lockState?: TicketState;
  showAssignee: boolean;
  onChange: (_params: ListTicketsParams) => void;
  onAssetFilterChange: (_asset: string) => void;
}

const controlClass =
  'h-9 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-border/80 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60';

export default function TicketListFilters({
  filters,
  assetFilter,
  assetOptions,
  lockState,
  showAssignee,
  onChange,
  onAssetFilterChange,
}: TicketListFiltersProps) {
  const { user } = useAuth();
  const access = ticketAccess(user);
  const canPickAssignee = showAssignee && (access.manage || access.readOnly);
  const priorityQuery = useTicketPriorities();
  const priorities = priorityQuery.data ?? [];
  const [searchText, setSearchText] = useState(filters.search ?? '');
  const [searchError, setSearchError] = useState('');

  const usersQuery = useQuery({
    queryKey: ['tickets', 'filter-users', user?.user_id],
    queryFn: () => ticketService.responsibilityUsers(''),
    enabled: canPickAssignee,
    staleTime: 60_000,
    retry: false,
  });
  const eligibleUsers = usersQuery.data?.items ?? [];

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = searchText.trim();
      if (!trimmed) {
        setSearchError('');
        if (filters.search !== undefined) {
          onChange({ ...filters, search: undefined });
        }
        return;
      }
      const parsed = searchSchema.safeParse(trimmed);
      if (!parsed.success) {
        setSearchError(parsed.error.issues[0]?.message ?? 'Invalid search.');
        return;
      }
      setSearchError('');
      if (parsed.data !== filters.search) {
        onChange({ ...filters, search: parsed.data });
      }
    }, 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchText.trim();
    if (!trimmed) {
      setSearchError('');
      onChange({ ...filters, search: undefined });
      return;
    }
    const parsed = searchSchema.safeParse(trimmed);
    if (!parsed.success) {
      setSearchError(parsed.error.issues[0]?.message ?? 'Invalid search.');
      return;
    }
    setSearchError('');
    onChange({ ...filters, search: parsed.data });
  };

  const hasActiveFilters = Boolean(
    filters.search ||
    (!lockState && filters.state) ||
    filters.priority_id ||
    filters.assignee_user_id ||
    assetFilter
  );

  const handleReset = () => {
    setSearchText('');
    setSearchError('');
    onAssetFilterChange('');
    onChange({});
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex flex-col gap-2"
      aria-label="Filter tickets"
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="text"
            inputMode="search"
            name="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            maxLength={80}
            aria-label="Search tickets by title, number, or host"
            placeholder="Search by title, #number, or host…"
            className="h-9 w-full rounded-md border border-border bg-surface-1 pl-9 pr-8 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {searchText ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchText('');
                setSearchError('');
                onChange({ ...filters, search: undefined });
              }}
              className="absolute right-2 top-1/2 inline-flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              aria-label="Filter by asset"
              value={assetFilter}
              onChange={(e) => onAssetFilterChange(e.target.value)}
              className={`${controlClass} min-w-[100px] appearance-none pr-7`}
            >
              <option value="">Asset: All</option>
              {assetOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by priority"
              value={filters.priority_id ?? ''}
              disabled={!priorities.length}
              onChange={(e) =>
                onChange({
                  ...filters,
                  priority_id: e.target.value
                    ? Number(e.target.value)
                    : undefined,
                })
              }
              className={`${controlClass} appearance-none pr-7`}
            >
              <option value="">Priority</option>
              {priorities.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by status"
              value={lockState ?? filters.state ?? ''}
              disabled={Boolean(lockState)}
              onChange={(e) =>
                onChange({
                  ...filters,
                  state: (e.target.value || undefined) as
                    TicketState | undefined,
                })
              }
              className={`${controlClass} appearance-none pr-7`}
            >
              <option value="">Status</option>
              {ticketStates.map((state) => (
                <option key={state} value={state}>
                  {humanStateLabel(state, 0)}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>

          {canPickAssignee ? (
            <div className="relative">
              <select
                aria-label="Filter by assignee"
                value={filters.assignee_user_id ?? ''}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    assignee_user_id: e.target.value || undefined,
                  })
                }
                className={`${controlClass} max-w-[160px] appearance-none pr-7`}
              >
                <option value="">Assignee</option>
                {eligibleUsers.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.display_name || person.username}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
          ) : null}

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {searchError ? (
        <p role="alert" className="text-xs text-critical">
          {searchError}
        </p>
      ) : null}
    </form>
  );
}
