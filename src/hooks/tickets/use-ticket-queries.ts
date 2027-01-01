import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { ticketService } from '@/services/tickets/ticket-service';
import { withStateCatalog } from '@/services/tickets/ticket-contract';
import type { ListTicketsParams, Ticket } from '@/types/ticket';
import { useAuth } from '@/hooks/auth/use-auth';
import { queryKeys } from '@/lib/react-query/query-keys';

export function useTicketStates() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['tickets', 'states', user?.user_id],
    queryFn: ticketService.states,
    enabled: Boolean(user?.user_id),
    staleTime: 60_000,
    retry: false,
  });
}

export function useTicketSummaryQuery(enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['tickets', 'summary', user?.user_id],
    queryFn: ticketService.summary,
    enabled: enabled && Boolean(user?.user_id),
    staleTime: 15_000,
    retry: 1,
  });
}

export function useTicketTimelineQuery(id: number, enabled = true) {
  const { user } = useAuth();
  return useInfiniteQuery({
    queryKey: ['tickets', 'timeline', user?.user_id, id],
    queryFn: ({ pageParam }) => ticketService.timeline(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: enabled && Boolean(user?.user_id),
  });
}

export function useTicketMentionsQuery(id: number, enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['tickets', 'mentions', user?.user_id, id],
    queryFn: () => ticketService.mentions(id),
    enabled: enabled && Boolean(user?.user_id),
    retry: false,
  });
}

export function useTicketsQuery(params: ListTicketsParams, enabled = true) {
  const { data: states } = useTicketStates();
  const { user } = useAuth();
  return useInfiniteQuery({
    queryKey: queryKeys.tickets.list(user?.user_id, params),
    queryFn: ({ pageParam }) => ticketService.list(params, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    select: (data) =>
      states
        ? {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items.map((ticket) =>
                withStateCatalog(ticket, states)
              ),
            })),
          }
        : data,
    enabled: enabled && Boolean(user?.user_id),
  });
}
export function useTicketDetailQuery(id: number, enabled = true) {
  const { data: states } = useTicketStates();
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.tickets.detail(user?.user_id, id),
    queryFn: () => ticketService.get(id),
    select: (ticket) => withStateCatalog(ticket, states),
    refetchOnWindowFocus: 'always',
    enabled: enabled && Boolean(user?.user_id),
  });
}
export function useTicketArticlesQuery(id: number, enabled = true) {
  const { user } = useAuth();
  return useInfiniteQuery({
    queryKey: queryKeys.tickets.articles(user?.user_id, id),
    queryFn: ({ pageParam }) => ticketService.articles(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: enabled && Boolean(user?.user_id),
  });
}
export function useTicketLinksQuery(id: number, enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.tickets.links(user?.user_id, id),
    queryFn: () => ticketService.links(id),
    enabled: enabled && Boolean(user?.user_id),
  });
}
export function useTicketResponsibilityNames(id: number, enabled: boolean) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['tickets', 'responsibility-names', user?.user_id, id],
    queryFn: () => ticketService.responsibilityNames(id),
    enabled: enabled && Boolean(user?.user_id),
    retry: false,
  });
}

export function useTicketOwnerQuery(
  ticket: Ticket | undefined,
  enabled: boolean
) {
  const { user } = useAuth();
  const actorId = user?.user_id ?? '';
  return useQuery({
    queryKey: queryKeys.tickets.owner(
      actorId,
      ticket?.id ?? 0,
      ticket?.updatedAt
    ),
    queryFn: () =>
      ticket ? ticketService.verifyOwner(ticket, actorId) : false,
    enabled: enabled && Boolean(ticket) && Boolean(actorId),
    retry: false,
    refetchOnWindowFocus: 'always',
  });
}
