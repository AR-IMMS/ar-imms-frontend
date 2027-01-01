import {
  articleDto,
  linksDto,
  ticketDto,
  ticketStates,
  ticketTimelineEntryDto,
  type Ticket,
  type TicketArticle,
  type TicketLinks,
  type TicketState,
  type TicketTimelineEntry,
} from '../../types/ticket';
import { z } from 'zod';

export const stateIdsSchema = z
  .object({
    NEW: z.number().int().positive(),
    OPEN: z.number().int().positive(),
    PENDING: z.number().int().positive(),
    CLOSED: z.number().int().positive(),
  })
  .refine((value) => new Set(Object.values(value)).size === 4);
export type StateIds = z.infer<typeof stateIdsSchema>;
export function parseStateIds(value?: string): StateIds | null {
  if (!value) return null;
  try {
    return stateIdsSchema.parse(JSON.parse(value));
  } catch {
    return null;
  }
}
export const configuredStates = parseStateIds(
  process.env.NEXT_PUBLIC_TICKET_STATE_IDS
);
function stateFor(id: number, states: StateIds | null): TicketState | null {
  return ticketStates.find((state) => states?.[state] === id) ?? null;
}
export function withStateCatalog(ticket: Ticket, states?: StateIds): Ticket {
  if (ticket.state !== null) return ticket;
  return states
    ? { ...ticket, state: stateFor(ticket.stateId, states) }
    : ticket;
}
export function mapTicket(value: unknown, states = configuredStates): Ticket {
  const dto = ticketDto.parse(value);
  return {
    id: dto.ticket_id,
    number: dto.number,
    title: dto.title,
    stateId: dto.state_id,
    state: dto.state !== undefined ? dto.state : stateFor(dto.state_id, states),
    priorityId: dto.priority_id,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
    ...(dto.pending_until !== undefined
      ? { pendingUntil: dto.pending_until }
      : {}),
    ...(dto.business_owner !== undefined
      ? { businessOwner: dto.business_owner }
      : {}),
    ...(dto.assignee !== undefined ? { assignee: dto.assignee } : {}),
    ...(dto.opened_by !== undefined ? { openedBy: dto.opened_by } : {}),
    ...(dto.asset_summary !== undefined
      ? { assetSummary: dto.asset_summary }
      : {}),
    ...(dto.has_incident !== undefined
      ? { hasIncident: dto.has_incident }
      : {}),
    ...(dto.is_archived !== undefined ? { isArchived: dto.is_archived } : {}),
    ...(dto.description !== undefined ? { description: dto.description } : {}),
    ...(dto.tags !== undefined ? { tags: dto.tags } : {}),
  };
}
export function mapArticle(value: unknown): TicketArticle {
  const dto = articleDto.parse(value);
  return {
    id: dto.article_id,
    type: dto.type,
    internal: dto.internal,
    body: dto.body_text,
    createdAt: dto.created_at,
    ...(dto.author !== undefined ? { author: dto.author } : {}),
    ...(dto.is_initial_description !== undefined
      ? { isInitialDescription: dto.is_initial_description }
      : {}),
  };
}
export function mapLinks(value: unknown): TicketLinks {
  const dto = linksDto.parse(value);
  return {
    incidentId: dto.incident_id,
    assetIds: dto.asset_ids,
    maintenanceIds: dto.maintenance_activity_ids,
    ...(dto.incident !== undefined ? { incident: dto.incident } : {}),
    ...(dto.assets !== undefined ? { assets: dto.assets } : {}),
    ...(dto.maintenance_activities !== undefined
      ? { maintenanceActivities: dto.maintenance_activities }
      : {}),
  };
}
export function mapTimelineEntry(value: unknown): TicketTimelineEntry {
  const dto = ticketTimelineEntryDto.parse(value);
  return {
    id: dto.id,
    action: dto.action,
    actor: dto.actor,
    changes: dto.changes,
    note: dto.note,
    occurredAt: dto.occurred_at,
  };
}
export function nextProgress(state: TicketState | null) {
  if (state === 'NEW' || state === 'PENDING') return 'OPEN';
  if (state === 'OPEN') return 'PENDING';
  return null;
}
export function ticketQuery(
  input: Record<string, string | number | undefined>
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input))
    if (value !== undefined) params.set(key, String(value));
  const query = params.toString();
  return query ? '?' + query : '';
}
