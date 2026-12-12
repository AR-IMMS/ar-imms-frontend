import type {
  IamPresenceStatus,
  IamRoleCode,
  IamUserDirectoryEntry,
  IamUserStatus,
} from '@/types/iam';

export const USER_LIST_PAGE_SIZE = 20;
export const USER_LIST_REFETCH_INTERVAL_MS = 30_000;
export const USER_LIST_SEARCH_DEBOUNCE_MS = 300;
export const USER_LIST_SEARCH_MIN_LENGTH = 2;
export const USER_LIST_SEARCH_MAX_LENGTH = 254;

export const USER_STATUS_FILTER_OPTIONS: readonly IamUserStatus[] = [
  'ACTIVE',
  'INACTIVE',
];

export const USER_PRESENCE_FILTER_OPTIONS: readonly IamPresenceStatus[] = [
  'ONLINE',
  'BUSY',
  'AWAY',
  'OFFLINE',
];

export const USER_LIST_SEARCH_HINTS = {
  tooShort: 'Enter at least 2 characters to search.',
  tooLong: 'Search can be at most 254 characters.',
  debouncing: 'Applying search…',
} as const;

export const USER_LIST_RESULT_MESSAGES = {
  tooShort: 'Enter at least 2 characters to search by username or email.',
  tooLong: 'Search can be at most 254 characters.',
  debouncing: 'Updating search results…',
} as const;

export const EMPTY_USER_DIRECTORY_ENTRIES: IamUserDirectoryEntry[] = [];

export const PRESENCE_STATUS_STYLES: Record<
  IamPresenceStatus,
  { badge: string; indicator: string }
> = {
  ONLINE: {
    badge: 'border-neon-green/30 bg-neon-green/10 text-neon-green',
    indicator: 'bg-neon-green',
  },
  BUSY: {
    badge: 'border-amber/30 bg-amber/10 text-amber',
    indicator: 'bg-amber',
  },
  AWAY: {
    badge: 'border-primary/30 bg-primary/10 text-primary',
    indicator: 'bg-primary',
  },
  OFFLINE: {
    badge: 'border-border bg-surface-2 text-muted-foreground',
    indicator: 'bg-muted-foreground',
  },
};

export const ROLE_COLORS: Record<IamRoleCode, string> = {
  IT_ADMIN: 'border-primary/35 bg-primary/10 text-primary',
  OPERATOR: 'border-entity-rack/35 bg-entity-rack/10 text-entity-rack',
  TECHNICIAN: 'border-entity-node/35 bg-entity-node/10 text-entity-node',
};

export const USER_STATUS_TONE_CLASSES: Record<IamUserStatus, string> = {
  ACTIVE: 'text-neon-green text-sm',
  INACTIVE: 'text-amber text-sm',
};
