import type { TicketPriorityMetadata } from '@/services/tickets/ticket-service';
import type { Ticket } from '@/types/ticket';

export const fieldClass =
  'min-h-10 w-full min-w-0 rounded-md border border-input bg-surface-1 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60';
export const secondaryButton =
  'inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface-1 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';
export const primaryButton =
  'inline-flex min-h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50';
export const panelClass =
  'min-w-0 rounded-lg border border-border bg-surface-1';
export const statusTone = {
  NEW: 'border-cyan/35 bg-cyan/10 text-cyan-ice',
  OPEN: 'border-neon-green/30 bg-neon-green/10 text-neon-green',
  PENDING: 'border-amber/35 bg-amber/10 text-amber',
  CLOSED: 'border-border bg-background/50 text-muted-foreground',
};
export const statusText = (ticket: Ticket) =>
  ticket.state ?? 'State #' + ticket.stateId;
export const badgeClass =
  'inline-flex whitespace-nowrap rounded-md border px-2.5 py-1 font-mono text-xs';
const priorityTones = {
  green: {
    badge: 'border-neon-green/30 bg-neon-green/10 text-neon-green',
  },
  neutral: {
    badge: 'border-border bg-background/25 text-muted-foreground',
  },
  cyan: {
    badge: 'border-cyan/25 bg-cyan/10 text-cyan-ice',
  },
  amber: {
    badge: 'border-amber/30 bg-amber/10 text-amber',
  },
  critical: {
    badge: 'border-critical/35 bg-critical/10 text-critical',
  },
};
export function ticketPriority(
  id: number,
  catalog: readonly TicketPriorityMetadata[]
) {
  const found = catalog.find((item) => item.id === id);
  const tone = found?.color ?? 'neutral';
  return {
    label: found?.label ?? 'Unknown priority',
    tone,
    ...priorityTones[tone],
  };
}
export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function formatRelativeTime(value: string): string {
  const ms = Date.now() - Date.parse(value);
  if (!Number.isFinite(ms)) return formatDateTime(value);
  const seconds = Math.floor(ms / 1000);
  if (seconds < 45) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 14) return `${days}d ago`;
  return formatDateTime(value);
}

export function userInitials(name: string | null | undefined): string {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return '??';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function humanStateLabel(
  state: Ticket['state'],
  stateId: number
): string {
  if (state === 'NEW') return 'New';
  if (state === 'OPEN') return 'Open';
  if (state === 'PENDING') return 'Pending';
  if (state === 'CLOSED') return 'Closed';
  return 'State #' + stateId;
}

export const priorityTextTone: Record<TicketPriorityMetadata['color'], string> =
  {
    green: 'text-neon-green',
    neutral: 'text-muted-foreground',
    cyan: 'text-primary',
    amber: 'text-amber',
    critical: 'text-critical',
  };
