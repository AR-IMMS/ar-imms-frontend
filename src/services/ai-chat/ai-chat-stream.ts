import { handleAuthError } from '@/lib/auth/auth-handlers';
import { AI_CHAT_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import { useAuthStore } from '@/stores/auth-store';
import type {
  AiChatSseFrame,
  AiChatStreamConnectionState,
} from '@/types/ai-chat';
import { parseAiChatSseBlock } from './ai-chat-stream-parser';

export { parseAiChatSseBlock };

const RECONNECT_DELAYS_MS = [1_000, 2_000, 5_000, 10_000] as const;

function resolveAiStreamUrl(sessionId: string): string {
  const path = AI_CHAT_ENDPOINTS.SESSION_STREAM(sessionId);
  const incidentBase =
    process.env.NEXT_PUBLIC_INCIDENT_API_URL?.trim().replace(/\/+$/, '') || '';
  const publicBase =
    process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, '') || '';

  if (
    typeof window !== 'undefined' &&
    process.env.NODE_ENV === 'development' &&
    (!incidentBase || incidentBase === publicBase)
  ) {
    return path;
  }

  const base = incidentBase || publicBase;
  return base ? `${base}${path}` : path;
}

export interface SubscribeAiChatStreamOptions {
  sessionId: string;
  lastEventId?: string | null;
  onEvent: (_frame: AiChatSseFrame) => void;
  onStateChange?: (_state: AiChatStreamConnectionState) => void;
}

export function subscribeAiChatStream({
  sessionId,
  lastEventId: initialLastEventId = null,
  onEvent,
  onStateChange,
}: SubscribeAiChatStreamOptions): () => void {
  const abortController = new AbortController();
  let stopped = false;
  let attempt = 0;
  let lastEventId = initialLastEventId;
  let reconnectTimer: number | null = null;

  const stopStream = () => {
    stopped = true;
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    onStateChange?.('closed');
  };

  const scheduleReconnect = () => {
    if (stopped) return;
    const delayMs =
      RECONNECT_DELAYS_MS[Math.min(attempt, RECONNECT_DELAYS_MS.length - 1)];
    onStateChange?.('reconnecting');
    attempt += 1;
    reconnectTimer = window.setTimeout(() => {
      void connect();
    }, delayMs);
  };

  async function connect(allowAuthRetry = true): Promise<void> {
    if (stopped) return;
    onStateChange?.(attempt === 0 ? 'connecting' : 'reconnecting');

    const headers = new Headers({
      Accept: 'text/event-stream',
      'Cache-Control': 'no-cache',
    });
    const token = useAuthStore.getState().accessToken;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (lastEventId) {
      headers.set('Last-Event-ID', lastEventId);
    }

    try {
      const response = await fetch(resolveAiStreamUrl(sessionId), {
        method: 'GET',
        headers,
        cache: 'no-store',
        signal: abortController.signal,
      });

      if (response.status === 403 || response.status === 404) {
        stopStream();
        return;
      }

      if (response.status === 401) {
        if (!allowAuthRetry) {
          stopStream();
          return;
        }
        try {
          await handleAuthError({
            status: 401,
            code: 'UNAUTHORIZED',
            message: 'Session expired while listening to AI chat stream.',
          });
        } catch {
          stopStream();
          return;
        }
        if (!stopped) {
          await connect(false);
        }
        return;
      }

      if (!response.ok || !response.body) {
        scheduleReconnect();
        return;
      }

      attempt = 0;
      onStateChange?.('live');

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (!stopped) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() ?? '';

        for (const block of blocks) {
          const frame = parseAiChatSseBlock(block);
          if (!frame) continue;
          // Anchor Last-Event-ID strictly on durable milestone events (never *.delta).
          if (frame.id !== null) {
            lastEventId = frame.id;
          }
          onEvent(frame);
        }
      }

      if (!stopped) {
        scheduleReconnect();
      }
    } catch (error: unknown) {
      if (
        stopped ||
        (error instanceof DOMException && error.name === 'AbortError')
      ) {
        return;
      }
      scheduleReconnect();
    }
  }

  void connect();

  return () => {
    stopStream();
    abortController.abort();
  };
}
