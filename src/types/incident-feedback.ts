export const INCIDENT_FEEDBACK_LABELS = [
  'accurate',
  'false_positive',
  'wrong_rca',
  'unhelpful_checklist',
] as const;

export type IncidentFeedbackLabel = (typeof INCIDENT_FEEDBACK_LABELS)[number];

export interface SubmitIncidentFeedbackRequest {
  investigation_id?: string | null;
  label: IncidentFeedbackLabel;
  confirmed_root_cause?: string | null;
  effective_steps?: string[];
  verified_by_engineer?: boolean;
  notes?: string | null;
}

export interface IncidentFeedbackAck {
  incident_id: string;
  investigation_id?: string | null;
  label: IncidentFeedbackLabel;
  verified_by_engineer: boolean;
  submitted_at: string;
  event_id: string;
}
