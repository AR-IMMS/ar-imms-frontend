import { z } from 'zod';

export const ticketStates = ['NEW', 'OPEN', 'PENDING', 'CLOSED'] as const;
export type TicketState = (typeof ticketStates)[number];
const positive = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const uuid = z.uuid();
const date = z.iso.datetime({ offset: true });
const title = z.string().trim().min(1, 'Enter a title.').max(200);
const description = z.string().trim().min(1, 'Enter text.').max(4000);
const note = z.string().trim().min(1, 'Enter a reason or outcome.').max(500);
const ids = z
  .array(uuid)
  .max(20)
  .refine(
    (values) => new Set(values).size === values.length,
    'Use each Asset ID once.'
  );

export const ticketIdentityDto = z.object({
  user_id: uuid,
  display_name: z.string(),
  username: z.string(),
  role: z.enum(['OPERATOR', 'TECHNICIAN']),
});
export type TicketIdentity = z.infer<typeof ticketIdentityDto>;

export const ticketAssetSummaryDto = z.object({
  count: z.number().int().min(0),
  primary_name: z.string().nullable(),
});
export type TicketAssetSummary = z.infer<typeof ticketAssetSummaryDto>;

export const ticketSummaryDto = z.object({
  all_active: z.number().int().min(0),
  new: z.number().int().min(0),
  open: z.number().int().min(0),
  pending: z.number().int().min(0),
  closed: z.number().int().min(0),
  archived: z.number().int().min(0),
  assigned_to_me: z.number().int().min(0),
  owned_by_me: z.number().int().min(0),
});
export type TicketSummaryCounts = z.infer<typeof ticketSummaryDto>;

export const ticketLinkedIncidentDto = z.object({
  id: z.string(),
  title: z.string(),
  severity: z.string(),
  status: z.string(),
});
export type TicketLinkedIncident = z.infer<typeof ticketLinkedIncidentDto>;

export const ticketLinkedAssetDto = z.object({
  id: z.string(),
  name: z.string(),
  asset_type: z.string(),
  lifecycle_state: z.string(),
  rack_label: z.string().nullable(),
  u_slot: z.string().nullable(),
});
export type TicketLinkedAsset = z.infer<typeof ticketLinkedAssetDto>;

export const ticketLinkedMaintenanceDto = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  scheduled_start_at: date.nullable(),
});
export type TicketLinkedMaintenance = z.infer<
  typeof ticketLinkedMaintenanceDto
>;

export const ticketTimelineEntryDto = z.object({
  id: z.string(),
  action: z.string(),
  actor: ticketIdentityDto.nullable(),
  changes: z.array(
    z.object({
      field: z.string(),
      from: z.union([z.string(), z.number(), z.boolean(), z.null()]),
      to: z.union([z.string(), z.number(), z.boolean(), z.null()]),
    })
  ),
  note: z.string().nullable(),
  occurred_at: date,
});
export type TicketTimelineEntry = {
  id: string;
  action: string;
  actor: TicketIdentity | null;
  changes: Array<{
    field: string;
    from: string | number | boolean | null;
    to: string | number | boolean | null;
  }>;
  note: string | null;
  occurredAt: string;
};

export const ticketMentionDto = z.object({
  mention_id: positive,
  user: ticketIdentityDto,
  created_at: date,
});
export type TicketMention = z.infer<typeof ticketMentionDto>;

export const ticketDto = z.object({
  ticket_id: positive,
  number: z.string().min(1),
  title: z.string(),
  state_id: positive,
  priority_id: positive,
  created_at: date,
  updated_at: date,
  state: z.enum(ticketStates).nullable().optional(),
  pending_until: date.nullable().optional(),
  business_owner: ticketIdentityDto.nullable().optional(),
  assignee: ticketIdentityDto.nullable().optional(),
  opened_by: ticketIdentityDto.nullable().optional(),
  asset_summary: ticketAssetSummaryDto.optional(),
  has_incident: z.boolean().optional(),
  is_archived: z.boolean().optional(),
  description: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
});
export const articleDto = z.object({
  article_id: positive,
  type: z.string(),
  internal: z.boolean(),
  body_text: z.string().nullable(),
  created_at: date,
  author: ticketIdentityDto.nullable().optional(),
  is_initial_description: z.boolean().optional(),
});
export const linksDto = z.object({
  incident_id: z.string().nullable(),
  asset_ids: z.array(uuid),
  maintenance_activity_ids: z.array(z.string()),
  incident: ticketLinkedIncidentDto.nullable().optional(),
  assets: z.array(ticketLinkedAssetDto).optional(),
  maintenance_activities: z.array(ticketLinkedMaintenanceDto).optional(),
});
export const articleReceiptDto = z.object({
  ticket_id: positive,
  article_id: positive,
});
export const cursorDto = z.object({
  type: z.literal('cursor'),
  next_cursor: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,96}$/)
    .nullable(),
});
export const searchSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(
    /^(?=.*[\p{L}\p{N}])[\p{L}\p{M}\p{N} #_.-]+$/u,
    'Use letters, numbers, spaces, or # _ . -.'
  );
export const ticketListSchema = z.strictObject({
  page_size: positive.max(25).optional(),
  state: z.enum(ticketStates).optional(),
  priority_id: positive.optional(),
  business_owner_user_id: uuid.optional(),
  assignee_user_id: uuid.optional(),
  tag: z.string().trim().min(1).max(40).optional(),
  search: searchSchema.optional(),
});
export type ListTicketsParams = z.infer<typeof ticketListSchema>;

export const ticketInputs = {
  archive: z.strictObject({ reason: note }),
  restore: z.strictObject({ reason: note }),
  evidence: z.strictObject({ grant: z.string().min(1).max(2048) }),
  create: z.strictObject({
    title,
    description,
    priority_id: positive,
    business_owner_user_id: uuid,
    assignee_user_id: uuid,
    asset_ids: ids.optional(),
  }),
  update: z
    .strictObject({ title: title.optional(), priority_id: positive.optional() })
    .refine((value) =>
      Object.values(value).some((field) => field !== undefined)
    ),
  responsibilities: z
    .strictObject({
      business_owner_user_id: uuid.optional(),
      assignee_user_id: uuid.optional(),
    })
    .refine(
      (value) => Object.values(value).some((field) => field !== undefined),
      'Enter a Business Owner or an Assignee.'
    ),
  progress: z
    .strictObject({
      state: z.enum(['OPEN', 'PENDING']),
      pending_until: date.optional(),
    })
    .refine(
      (value) => (value.state === 'PENDING') === Boolean(value.pending_until),
      {
        path: ['pending_until'],
        message: 'A deadline is required for Pending only.',
      }
    ),
  article: z.strictObject({ body: description }),
  links: z.strictObject({ asset_ids: ids }),
  close: z.strictObject({ outcome: note }),
  reopen: z.strictObject({ reason: note }),
};
export type TicketAction = keyof typeof ticketInputs;
export type TicketInput<A extends TicketAction> = z.infer<
  (typeof ticketInputs)[A]
>;
export type TicketDTO = z.infer<typeof ticketDto>;

export type Ticket = {
  id: number;
  number: string;
  title: string;
  stateId: number;
  state: TicketState | null;
  priorityId: number;
  createdAt: string;
  updatedAt: string;
  pendingUntil?: string | null;
  businessOwner?: TicketIdentity | null;
  assignee?: TicketIdentity | null;
  openedBy?: TicketIdentity | null;
  assetSummary?: TicketAssetSummary;
  hasIncident?: boolean;
  isArchived?: boolean;
  description?: string | null;
  tags?: string[];
};
export type TicketArticle = {
  id: number;
  type: string;
  internal: boolean;
  body: string | null;
  createdAt: string;
  author?: TicketIdentity | null;
  isInitialDescription?: boolean;
};
export type TicketLinks = {
  incidentId: string | null;
  assetIds: string[];
  maintenanceIds: string[];
  incident?: TicketLinkedIncident | null;
  assets?: TicketLinkedAsset[];
  maintenanceActivities?: TicketLinkedMaintenance[];
};
export type TicketPage<T> = { items: T[]; nextCursor: string | null };
