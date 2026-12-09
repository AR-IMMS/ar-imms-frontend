import {
  AssetApiLifecycleState,
  AssetApiRackStatus,
  AssetApiType,
  LabelFormat,
  NodeAssignmentState,
  NodeLifecycleAction,
  NodeLifecycleOperationStage,
  NodeLifecycleState,
  RackLifecycleState,
  RackRotation,
} from '@/types/assets';
import type { RoomStatus } from '@/types/asset-topology';

export const CAPACITY_COLOR: Record<
  'AVAILABLE' | 'EXPANDING' | 'FULL',
  string
> = {
  AVAILABLE: 'text-neon-green border-neon-green/30 bg-neon-green/5',
  EXPANDING: 'text-amber border-amber/30 bg-amber/5',
  FULL: 'text-critical border-critical/30 bg-critical/5',
};

export const LIFECYCLE_COLOR: Record<
  NodeLifecycleState | RackLifecycleState,
  string
> = {
  CREATED: 'text-muted-foreground border-border bg-surface-2',
  DISCOVERED: 'text-entity-node border-entity-node/30 bg-entity-node/10',
  READY: 'text-primary border-primary/30 bg-primary/10',
  ACTIVE: 'text-neon-green border-neon-green/30 bg-neon-green/10',
  DRAINING: 'text-amber border-amber/30 bg-amber/10',
  RETIRED: 'text-critical border-critical/30 bg-critical/10',
};

export const LIFECYCLE_COLOR_DOT: Record<
  NodeLifecycleState | RackLifecycleState,
  string
> = {
  CREATED: 'bg-muted-foreground',
  DISCOVERED: 'bg-entity-node',
  READY: 'bg-primary',
  ACTIVE: 'bg-neon-green',
  DRAINING: 'bg-amber',
  RETIRED: 'bg-critical',
};

export const LIFECYCLE_COLOR_BORDER: Record<
  NodeLifecycleState | RackLifecycleState,
  string
> = {
  CREATED: 'border-border',
  DISCOVERED: 'border-entity-node/40',
  READY: 'border-primary/40',
  ACTIVE: 'border-neon-green/40',
  DRAINING: 'border-amber/40',
  RETIRED: 'border-critical/50',
};

export const LIFECYCLE_COLOR_TEXT: Record<
  NodeLifecycleState | RackLifecycleState,
  string
> = {
  CREATED: 'text-muted-foreground',
  DISCOVERED: 'text-entity-node',
  READY: 'text-primary',
  ACTIVE: 'text-neon-green',
  DRAINING: 'text-amber',
  RETIRED: 'text-critical',
};

export const ASSIGNMENT_COLOR: Record<NodeAssignmentState, string> = {
  UNASSIGNED: 'text-amber border-amber/30 bg-amber/10',
  ASSIGNED: 'text-neon-green border-neon-green/30 bg-neon-green/10',
  MOVED: 'text-primary border-primary/30 bg-primary/10',
};

export const ASSIGNMENT_COLOR_TEXT: Record<NodeAssignmentState, string> = {
  UNASSIGNED: 'text-critical',
  ASSIGNED: 'text-neon-green',
  MOVED: 'text-amber',
};

export const ASSET_LIFECYCLE_COLOR: Record<AssetApiLifecycleState, string> = {
  ACTIVE: 'text-neon-green border-neon-green/30 bg-neon-green/10',
  MAINTENANCE: 'text-amber border-amber/30 bg-amber/10',
  RETIRED: 'text-critical border-critical/30 bg-critical/10',
};

export const ASSET_LIFECYCLE_DOT: Record<AssetApiLifecycleState, string> = {
  ACTIVE: 'bg-neon-green',
  MAINTENANCE: 'bg-amber',
  RETIRED: 'bg-critical',
};

export const ASSET_LIFECYCLE_BORDER: Record<AssetApiLifecycleState, string> = {
  ACTIVE: 'border-border hover:border-primary/50',
  MAINTENANCE: 'border-amber/40 hover:border-amber/70',
  RETIRED: 'border-critical/40 hover:border-critical/70',
};

export const ASSET_LIFECYCLE_TEXT: Record<AssetApiLifecycleState, string> = {
  ACTIVE: 'text-neon-green',
  MAINTENANCE: 'text-amber',
  RETIRED: 'text-critical',
};

export const ROOM_STATUS_COLOR: Record<RoomStatus, string> = {
  ACTIVE: 'text-neon-green border-neon-green/30 bg-neon-green/10',
  RETIRED: 'text-critical border-critical/30 bg-critical/10',
};

export const RACK_STATUS_COLOR: Record<AssetApiRackStatus, string> = {
  ACTIVE: 'text-neon-green border-neon-green/30 bg-neon-green/10',
  RETIRED: 'text-critical border-critical/30 bg-critical/10',
};

export const RACK_ROTATIONS: readonly RackRotation[] = [0, 90, 180, 270];

export const RACK_ROTATION_LABEL: Record<RackRotation, string> = {
  0: '0° N',
  90: '90° E',
  180: '180° S',
  270: '270° W',
};

export const RACK_DEFAULT_U_CAPACITY = 42;
export const RACK_U_CAPACITY_PRESETS: readonly number[] = [24, 42, 48];
export const ASSET_NAME_MAX_LENGTH = 128;
export const ASSET_PAGE_SIZE_MAX = 100;

export const CANVAS_ZOOM_CONFIG = {
  initialScale: 1,
  minScale: 0.4,
  maxScale: 2.0,
  focusScale: 1.25,
  focusAnimationMs: 400,
} as const;

export const ROOM_GRID_LAYOUT = {
  minCellWidthPx: 210,
  minCellHeightPx: 252,
  gapRem: 1,
} as const;

export const DEFAULT_ASSET_TYPE: AssetApiType = 'NODE';
export const NODE_LIFECYCLE_OPS_LIMIT = 100;
export const NODE_LIFECYCLE_OPS_POLL_MS = 15_000;
export const PENDING_OPS_PAGE_SIZES = [10, 20, 50] as const;
export const UNAVAILABLE_FIELD_TEXT = 'N/A';

export const DRAWER_FILTER_TABS = ['all', 'racks', 'nodes'] as const;
export type DrawerFilterTab = (typeof DRAWER_FILTER_TABS)[number];

export const DRAWER_SECTION_TABS = ['unmapped', 'retired'] as const;
export type DrawerSectionTab = (typeof DRAWER_SECTION_TABS)[number];

export const RETIRED_DRAWER_FILTER_TABS = [
  'all',
  'rooms',
  'racks',
  'nodes',
] as const;
export type RetiredDrawerFilterTab =
  (typeof RETIRED_DRAWER_FILTER_TABS)[number];

export const NODE_OPERATION_ACTIONS: readonly NodeLifecycleAction[] = [
  'RETIRE',
  'UNRETIRE',
  'UNMAP',
  'ENTER_MAINTENANCE',
  'EXIT_MAINTENANCE',
];

export const ACTIVE_NODE_OPERATION_STAGES: readonly Exclude<
  NodeLifecycleOperationStage,
  'COMPLETE'
>[] = [
  'GATE_CLOSE_PENDING',
  'CORE_CHANGE_PENDING',
  'COMMIT_PENDING_GATE_FINALIZE',
  'ABORT_PENDING_GATE_RESTORE',
];

export const NODE_OPERATION_ACTION_LABEL: Record<NodeLifecycleAction, string> =
  {
    RETIRE: 'Retire Node',
    UNRETIRE: 'Restore Node',
    UNMAP: 'Unmap Node',
    ENTER_MAINTENANCE: 'Enter Maintenance',
    EXIT_MAINTENANCE: 'Exit Maintenance',
  };

export const NODE_OPERATION_STAGE_LABEL: Record<
  NodeLifecycleOperationStage,
  string
> = {
  GATE_CLOSE_PENDING: 'Gate Close Pending',
  CORE_CHANGE_PENDING: 'Core Change Pending',
  COMMIT_PENDING_GATE_FINALIZE: 'Commit Pending Finalize',
  ABORT_PENDING_GATE_RESTORE: 'Abort Pending Restore',
  COMPLETE: 'Complete',
};

export const LABEL_EXPORT_MAX_TARGETS = 100;
export const LABEL_EXPORT_FORMATS: readonly LabelFormat[] = ['pdf', 'svg'];
export const LABEL_EXPORT_FORMAT_META: Record<
  LabelFormat,
  { label: string; description: string; extension: string; mime: string }
> = {
  pdf: {
    label: 'PDF Document',
    description: 'Printable label sheet',
    extension: 'pdf',
    mime: 'application/pdf',
  },
  svg: {
    label: 'SVG Vector',
    description: 'Scalable vector sheet',
    extension: 'svg',
    mime: 'image/svg+xml',
  },
};

export const BULK_LABEL_FILTER_TABS = ['all', 'racks', 'nodes'] as const;
export type BulkLabelFilterTab = (typeof BULK_LABEL_FILTER_TABS)[number];

export const QR_RENDER_OPTIONS = {
  errorCorrectionLevel: 'H' as const,
  margin: 2,
  width: 320,
  color: { dark: '#08111f', light: '#ffffff' },
};

export const LABEL_EXPORT_FILENAME_PREFIX = 'ar-imms-labels';
export const QR_PNG_FILENAME_PREFIX = 'ar-imms-qr';
