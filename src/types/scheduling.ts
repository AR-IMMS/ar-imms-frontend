export type MaintenanceWindowStatus =
  'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export type ScheduleProposalStatus =
  | 'GENERATING'
  | 'PROPOSED'
  | 'ABSTAINED'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'FAILED';

export type ProposalUrgency = 'ROUTINE' | 'URGENT';

export interface MaintenanceWindowSummary {
  window_id: string;
  title: string;
  reason: string;
  scope_type: 'SITE' | 'ROOM' | 'RACK' | 'ASSET';
  scope_ids: string[];
  resolved_asset_refs: string[];
  starts_at_utc: string;
  ends_at_utc: string;
  status: MaintenanceWindowStatus;
  incident_id: string | null;
  ticket_id: number | null;
  suppressed_alert_count: number;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface CandidateSlotSummary {
  slot_index: number;
  starts_at_utc: string;
  ends_at_utc: string;
  score: number;
  blast_radius_count: number;
}

export interface ScheduleProposalSummary {
  proposal_id: string;
  trigger_source: string;
  urgency: ProposalUrgency;
  status: ScheduleProposalStatus;
  synthesis_mode: string;
  target_asset_refs: string[];
  incident_id: string | null;
  ticket_id: number | null;
  candidate_slots: CandidateSlotSummary[];
  rationale: string | null;
  abstain_reason: string | null;
  approved_window_id: string | null;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface RequestScheduleProposalRequest {
  target_asset_refs: string[];
  duration_minutes: number;
  search_from_utc: string;
  search_to_utc: string;
  urgency: ProposalUrgency;
  incident_id?: string | null;
  ticket_id?: number | null;
}
