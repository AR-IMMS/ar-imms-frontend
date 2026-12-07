'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useRouter } from 'next/navigation';
import {
  Bell,
  CheckCheck,
  CircleAlert,
  MessageSquareText,
  TicketCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/auth/use-auth';
import { useTicketEventNotifications } from '@/hooks/tickets/use-ticket-event-notifications';
import {
  useMyTicketsQuery,
  useTicketsQuery,
} from '@/hooks/tickets/use-ticket-queries';
import { hasAnyRole, hasRole } from '@/lib/auth/auth-permissions';
import {
  buildTicketNotifications,
  type TicketNotification,
  type TicketNotificationTone,
} from '@/features/web-dashboard/tickets/lib/ticket-notifications';

const MAX_VISIBLE_NOTIFICATIONS = 40;

export function TicketNotificationCenter() {
  const router = useRouter();
  const { user } = useAuth();
  const shouldUseAssignedTickets =
    hasRole(user, 'TECHNICIAN') && !hasAnyRole(user, ['IT_ADMIN', 'OPERATOR']);
  const allTicketsQuery = useTicketsQuery(undefined, !shouldUseAssignedTickets);
  const assignedTicketsQuery = useMyTicketsQuery(
    undefined,
    shouldUseAssignedTickets
  );
  const ticketsQuery = shouldUseAssignedTickets
    ? assignedTicketsQuery
    : allTicketsQuery;
  const ticketRoute = shouldUseAssignedTickets ? '/tickets/me' : '/tickets';
  // Temporarily pause the SSE connection while its reconnect behavior is fixed.
  const realtime = useTicketEventNotifications({
    enabled: false,
    userId: user?.user_id,
  });
  const snapshotNotifications = useMemo(
    () => buildTicketNotifications(ticketsQuery.data ?? []),
    [ticketsQuery.data]
  );
  const notifications = useMemo(
    () =>
      mergeNotifications([...realtime.notifications, ...snapshotNotifications]),
    [realtime.notifications, snapshotNotifications]
  );
  const storageKey = `ar-imms:ticket-notifications:read:${user?.user_id ?? 'operator'}`;
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const hydrateTimer = window.setTimeout(() => {
      setReadIds(readStoredIds(storageKey));
    }, 0);

    return () => window.clearTimeout(hydrateTimer);
  }, [storageKey]);

  const unreadCount = notifications.filter(
    (item) => !readIds.has(item.id)
  ).length;

  function persistRead(next: Set<string>) {
    setReadIds(next);
    window.localStorage.setItem(
      storageKey,
      JSON.stringify([...next].slice(-200))
    );
  }

  function markAllRead() {
    persistRead(new Set([...readIds, ...notifications.map((item) => item.id)]));
  }

  function openTicket(item: TicketNotification) {
    persistRead(new Set([...readIds, item.id]));
    window.sessionStorage.setItem('ar-imms:open-ticket', item.ticketId);
    setOpen(false);
    router.push(ticketRoute);
  }

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`Ticket notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
          className="relative grid size-9 place-items-center rounded-md border border-border bg-surface-1 text-muted-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Bell className="size-4" aria-hidden="true" />
          {unreadCount ? (
            <span className="absolute -right-1 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full border-2 border-surface-1 bg-destructive px-1 font-mono text-xs font-bold leading-none tabular-nums text-destructive-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          ) : null}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={10}
          className="z-50 w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-lg border border-border bg-surface-1 shadow-xl outline-none overscroll-contain"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div>
              <div className="text-sm font-semibold text-foreground">
                Notifications
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                {unreadCount
                  ? `${unreadCount} unread workflow updates`
                  : "You're up to date"}
                {realtime.status === 'reconnecting'
                  ? ' · reconnecting live feed'
                  : ''}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {unreadCount ? (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CheckCheck className="size-3.5" aria-hidden="true" /> Mark
                  all read
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Close notifications"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="max-h-[min(520px,70vh)] overflow-y-auto p-2 custom-scrollbar">
            {ticketsQuery.isLoading ? (
              <div className="px-3 py-10 text-center text-xs text-muted-foreground">
                Syncing ticket activity…
              </div>
            ) : notifications.length ? (
              notifications.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => openTicket(item)}
                  className={`flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${readIds.has(item.id) ? 'opacity-70' : 'bg-primary/5'}`}
                >
                  <NotificationIcon tone={item.tone} title={item.title} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-3">
                      <span className="truncate text-xs font-semibold text-foreground">
                        {item.title}
                      </span>
                      {!readIds.has(item.id) ? (
                        <span className="size-2 shrink-0 rounded-full bg-primary" />
                      ) : null}
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-xs font-medium text-primary">
                      {item.ticketCode}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
                      {item.body}
                    </span>
                    <span className="mt-1 block text-xs tabular-nums text-muted-foreground">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </span>
                </button>
              ))
            ) : (
              <div className="grid place-items-center gap-2 px-4 py-12 text-center">
                <TicketCheck
                  className="size-7 text-neon-green"
                  aria-hidden="true"
                />
                <div className="text-sm font-semibold text-foreground">
                  No ticket updates yet
                </div>
                <div className="text-xs text-muted-foreground">
                  Workflow activity will appear here.
                </div>
              </div>
            )}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function NotificationIcon({
  tone,
  title,
}: {
  tone: TicketNotificationTone;
  title: string;
}) {
  const toneClass = {
    cyan: 'bg-primary/10 text-primary',
    purple: 'bg-entity-node/10 text-entity-node',
    amber: 'bg-amber/10 text-amber',
    green: 'bg-neon-green/10 text-neon-green',
    red: 'bg-critical/10 text-critical',
  }[tone];
  const Icon = title.includes('note')
    ? MessageSquareText
    : title.includes('review')
      ? TicketCheck
      : CircleAlert;
  return (
    <span
      className={`grid size-9 shrink-0 place-items-center rounded-lg ${toneClass}`}
    >
      <Icon className="size-4" />
    </span>
  );
}

function formatRelativeTime(value: string) {
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(value)) / 1000)
  );
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function mergeNotifications(notifications: TicketNotification[]) {
  const seenIds = new Set<string>();

  return notifications
    .filter((item) => {
      if (seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    })
    .sort(
      (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt)
    )
    .slice(0, MAX_VISIBLE_NOTIFICATIONS);
}

function readStoredIds(storageKey: string) {
  try {
    const stored = window.localStorage.getItem(storageKey);
    return new Set(stored ? (JSON.parse(stored) as string[]) : []);
  } catch {
    return new Set<string>();
  }
}
