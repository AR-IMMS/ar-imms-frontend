export const MAINTENANCE_STATUSES = [
  'PLANNED',
  'IN_PROGRESS',
  'COMPLETED',
  'ABORTED',
  'CANCELLED',
] as const;

export type MaintenanceStatus = (typeof MAINTENANCE_STATUSES)[number];

export const MAINTENANCE_OUTCOMES = [
  'RESOLVED_CONFIRMED',
  'PARTIAL',
  'UNRESOLVED',
  'INSPECTION_ONLY',
  'NO_ACTION',
] as const;

export type MaintenanceOutcome = (typeof MAINTENANCE_OUTCOMES)[number];

export const MAINTENANCE_STEP_STATUSES = [
  'PENDING',
  'IN_PROGRESS',
  'COMPLETED',
  'SKIPPED',
  'FAILED',
] as const;

export type MaintenanceStepStatus = (typeof MAINTENANCE_STEP_STATUSES)[number];

export const MAINTENANCE_STEP_RESULT_STATUSES = [
  'IN_PROGRESS',
  'COMPLETED',
  'SKIPPED',
  'FAILED',
] as const;

export type MaintenanceStepResultStatus =
  (typeof MAINTENANCE_STEP_RESULT_STATUSES)[number];

export interface MaintenanceStep {
  step_id: string;
  title: string;
  runbook_ref?: string | null;
  status: MaintenanceStepStatus;
  note?: string | null;
  recorded_by?: string | null;
  recorded_at?: string | null;
}

export interface MaintenanceActivity {
  activity_id: string;
  ticket_id: number;
  incident_id?: string | null;
  title: string;
  description?: string | null;
  status: MaintenanceStatus;
  asset_ids: string[];
  requires_asset_lock: boolean;
  steps: MaintenanceStep[];
  outcome?: MaintenanceOutcome | null;
  outcome_note?: string | null;
  abort_reason?: string | null;
  cancel_reason?: string | null;
  assigned_to?: string | null;
  created_by: string;
  started_by?: string | null;
  completed_by?: string | null;
  created_at: string;
  started_at?: string | null;
  completed_at?: string | null;
  updated_at: string;
}

export interface ListMaintenanceActivitiesParams {
  cursor?: string | null;
  page_size?: number | null;
  ticket_id?: number | null;
  incident_id?: string | null;
  status?: MaintenanceStatus | null;
  asset_id?: string | null;
}

export interface CreateMaintenanceStepInput {
  step_id?: string;
  title: string;
  runbook_ref?: string | null;
}

export interface CreateMaintenanceActivityRequest {
  ticket_id: number;
  incident_id?: string | null;
  title: string;
  description?: string | null;
  asset_ids?: string[];
  requires_asset_lock?: boolean;
  assigned_to?: string | null;
  steps?: CreateMaintenanceStepInput[];
}

export interface RecordMaintenanceStepRequest {
  status: MaintenanceStepStatus;
  note?: string | null;
}

export interface CompleteMaintenanceActivityRequest {
  outcome: MaintenanceOutcome;
  outcome_note?: string | null;
}

export interface AbortMaintenanceActivityRequest {
  reason: string;
}

export interface CancelMaintenanceActivityRequest {
  reason: string;
}
