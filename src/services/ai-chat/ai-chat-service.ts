import { httpGetSingle, httpRequestSingle } from '@/lib/http/http-methods';
import { AI_CHAT_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import type {
  AiChatRun,
  AiChatSession,
  SubmitAiChatRequest,
  SubmitAiChatResponse,
} from '@/types/ai-chat';

const AI_SERVICE_NAME = 'incident' as const;

export const aiChatService = {
  submitChat: (payload: SubmitAiChatRequest): Promise<SubmitAiChatResponse> =>
    httpRequestSingle<SubmitAiChatResponse>(AI_CHAT_ENDPOINTS.CHAT, {
      service: AI_SERVICE_NAME,
      method: 'POST',
      json: payload,
      retry: { limit: 0 },
    }).then(({ data }) => data),

  listSessions: (): Promise<AiChatSession[]> =>
    httpGetSingle<{ items: AiChatSession[] }>(AI_CHAT_ENDPOINTS.SESSIONS, {
      service: AI_SERVICE_NAME,
    }).then(({ data }) => data.items ?? []),

  getRun: (runId: string): Promise<AiChatRun> =>
    httpGetSingle<AiChatRun>(AI_CHAT_ENDPOINTS.RUN_BY_ID(runId), {
      service: AI_SERVICE_NAME,
    }).then(({ data }) => data),
};
