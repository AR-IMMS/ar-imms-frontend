import {
  AssetApiLifecycleState,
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
  CREATED:
    'text-zinc-400 border-zinc-500/30 bg-zinc-500/5 light:bg-zinc-500 light:border-background light:text-white',
  DISCOVERED:
    'text-purple-400 border-purple-500/30 bg-purple-500/5 light:bg-purple-500 light:border-background light:text-white',
  READY:
    'text-cyan-400 border-cyan-500/30 bg-cyan-500/5 light:bg-cyan-500 light:border-background light:text-white',
  ACTIVE:
    'text-neon-green border-neon-green/30 bg-neon-green/5 light:bg-neon-green light:border-background light:text-white',
  DRAINING:
    'text-amber border-amber/30 bg-amber/5 light:bg-amber light:border-background light:text-white',
  RETIRED:
    'text-critical border-critical/30 bg-critical/5 light:bg-critical light:border-background light:text-white',
};

export const LIFECYCLE_COLOR_DOT: Record<
  NodeLifecycleState | RackLifecycleState,
  string
> = {
  CREATED: 'bg-zinc-400 shadow-[0_0_8px_rgba(156,163,175,0.6)]',
  DISCOVERED: 'bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.6)]',
  READY: 'bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.6)]',
  ACTIVE: 'bg-neon-green shadow-[0_0_8px_rgba(0,255,156,0.6)]',
  DRAINING: 'bg-amber shadow-[0_0_8px_rgba(255,200,87,0.6)] animate-pulse-dot',
  RETIRED:
    'bg-critical shadow-[0_0_8px_rgba(255,77,109,0.7)] animate-pulse-dot',
};

export const LIFECYCLE_COLOR_BORDER: Record<
  NodeLifecycleState | RackLifecycleState,
  string
> = {
  CREATED: 'border-zinc-400/40 light:border-zinc-400/90',
  DISCOVERED: 'border-purple-400/40 light:border-purple-400/90',
  READY: 'border-cyan-400/40 light:border-cyan-400/90',
  ACTIVE: 'border-neon-green/40 light:border-neon-green/90',
  DRAINING: 'border-amber/40 light:border-amber/90',
  RETIRED: 'border-critical/60 light:border-critical',
};

export const LIFECYCLE_COLOR_TEXT: Record<
  NodeLifecycleState | RackLifecycleState,
  string
> = {
  CREATED: 'text-zinc-400',
  DISCOVERED: 'text-purple-400',
  READY: 'text-cyan-400',
  ACTIVE: 'text-neon-green',
  DRAINING: 'text-amber',
  RETIRED: 'text-critical',
};

export const ASSIGNMENT_COLOR: Record<NodeAssignmentState, string> = {
  UNASSIGNED: 'text-amber border-amber/30 bg-amber/5',
  ASSIGNED: 'text-neon-green border-neon-green/30 bg-neon-green/5',
  MOVED: 'text-cyan border-cyan/30 bg-cyan/5',
};

export const ASSIGNMENT_COLOR_TEXT: Record<NodeAssignmentState, string> = {
  UNASSIGNED: 'text-critical',
  ASSIGNED: 'text-neon-green',
  MOVED: 'text-amber',
};

export const ASSET_LIFECYCLE_COLOR: Record<AssetApiLifecycleState, string> = {
  ACTIVE:
    'text-neon-green border-neon-green/30 bg-neon-green/5 light:bg-neon-green light:border-background light:text-white',
  MAINTENANCE:
    'text-amber border-amber/30 bg-amber/5 light:bg-amber light:border-background light:text-white',
  RETIRED:
    'text-critical border-critical/30 bg-critical/5 light:bg-critical light:border-background light:text-white',
};

export const ASSET_LIFECYCLE_DOT: Record<AssetApiLifecycleState, string> = {
  ACTIVE: 'bg-neon-green shadow-[0_0_8px_rgba(0,255,156,0.6)]',
  MAINTENANCE:
    'bg-amber shadow-[0_0_8px_rgba(255,200,87,0.6)] animate-pulse-dot',
  RETIRED:
    'bg-critical shadow-[0_0_8px_rgba(255,77,109,0.7)] animate-pulse-dot',
};

export const ASSET_LIFECYCLE_BORDER: Record<AssetApiLifecycleState, string> = {
  ACTIVE: 'border-neon-green/40 light:border-neon-green/90',
  MAINTENANCE: 'border-amber/40 light:border-amber/90',
  RETIRED: 'border-critical/60 light:border-critical',
};

export const ASSET_LIFECYCLE_TEXT: Record<AssetApiLifecycleState, string> = {
  ACTIVE: 'text-neon-green',
  MAINTENANCE: 'text-amber',
  RETIRED: 'text-critical',
};

export const ROOM_STATUS_COLOR: Record<RoomStatus, string> = {
  ACTIVE:
    'text-neon-green border-neon-green/30 bg-neon-green/5 light:bg-neon-green light:border-background light:text-white',
  RETIRED:
    'text-critical border-critical/30 bg-critical/5 light:bg-critical light:border-background light:text-white',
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
  minCellHeightPx: 280,
  gapRem: 1.25,
} as const;

export const DEFAULT_ASSET_TYPE: AssetApiType = 'NODE';
export const NODE_LIFECYCLE_OPS_LIMIT = 50;
export const UNAVAILABLE_FIELD_TEXT = 'N/A';

export const DRAWER_FILTER_TABS = ['all', 'racks', 'nodes'] as const;
export type DrawerFilterTab = (typeof DRAWER_FILTER_TABS)[number];

export const DRAWER_SECTION_TABS = ['unmapped', 'retired'] as const;
export type DrawerSectionTab = (typeof DRAWER_SECTION_TABS)[number];

export const RETIRED_DRAWER_FILTER_TABS = ['all', 'rooms', 'nodes'] as const;
export type RetiredDrawerFilterTab =
  (typeof RETIRED_DRAWER_FILTER_TABS)[number];

export const NODE_OPERATION_ACTION_LABEL: Record<NodeLifecycleAction, string> =
  {
    RETIRE: 'Retire Node',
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
