export type AiChatRunStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED';

export type AiChatStreamConnectionState =
  'idle' | 'connecting' | 'live' | 'reconnecting' | 'closed';

export type AiChatAnswerStatus = 'ok' | 'degraded' | 'abstain';

export interface AiChatSession {
  session_id: string;
  owner_id: string;
  title: string;
  last_run_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AiChatRunEvent {
  seq: number;
  event: string;
  summary: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

export interface AiChatRun {
  run_id: string;
  session_id: string;
  status: AiChatRunStatus;
  message: string;
  answer: string | null;
  detected_intent: string | null;
  response_payload: Record<string, unknown> | null;
  error: string | null;
  events: AiChatRunEvent[];
  created_at: string;
  updated_at: string;
}

export interface SubmitAiChatRequest {
  session_id?: string;
  message: string;
  context_hints?: Record<string, unknown>;
}

export interface SubmitAiChatResponse {
  run_id: string;
  session_id: string;
  status: AiChatRunStatus;
}

export interface AiChatSseFrame {
  /** Monotonic per-session sequence id for durable events; null for live-only deltas. */
  id: string | null;
  event: string;
  seq: number | null;
  run_id: string;
  session_id: string;
  summary: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

export interface AiToolCardState {
  call_id: string;
  tool: string;
  status: 'running' | 'done' | 'error';
  args_preview: Record<string, unknown>;
  result_summary: string;
  duration_ms: number | null;
  error_code: string | null;
}

export interface AiChatCitation {
  doc_id?: string;
  title?: string;
  source?: string;
  source_uri?: string;
}

export interface AiChatTimelineTurn {
  run_id: string;
  session_id: string;
  status: AiChatRunStatus;
  userMessage: string;
  detectedIntent: string | null;
  thinkingText: string;
  thinkingStartedAtMs: number | null;
  thinkingDurationMs: number | null;
  toolCards: AiToolCardState[];
  answerMarkdown: string;
  isStreamingAnswer: boolean;
  answerStatus: AiChatAnswerStatus | null;
  citations: AiChatCitation[];
  missingData: string[];
  error: string | null;
  contextIncidentId: string | null;
  contextAssetRef: string | null;
  createdAt: string;
}
