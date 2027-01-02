import { handleAuthError } from '@/lib/auth/auth-handlers';
import { INCIDENT_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import { useAuthStore } from '@/stores/auth-store';
import type {
  IncidentSseEvent,
  IncidentStreamConnectionState,
} from '@/types/incident';
import { parseSseBlock } from './incident-stream-parser';

const RECONNECT_DELAYS_MS = [1_000, 2_000, 5_000, 15_000, 30_000] as const;

export interface SubscribeIncidentStreamOptions {
  lastEventId?: string | null;
  onEvent: (_event: IncidentSseEvent) => void;
  onStateChange?: (_state: IncidentStreamConnectionState) => void;
}

function resolveStreamUrl(): string {
  const incidentBase =
    process.env.NEXT_PUBLIC_INCIDENT_API_URL?.trim().replace(/\/+$/, '') || '';
  const publicBase =
    process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, '') || '';

  if (
    typeof window !== 'undefined' &&
    process.env.NODE_ENV === 'development' &&
    (!incidentBase || incidentBase === publicBase)
  ) {
    return INCIDENT_ENDPOINTS.STREAM;
  }

  const base = incidentBase || publicBase;
  return base
    ? `${base}${INCIDENT_ENDPOINTS.STREAM}`
    : INCIDENT_ENDPOINTS.STREAM;
}

export function subscribeIncidentStream({
  lastEventId: initialLastEventId = null,
  onEvent,
  onStateChange,
}: SubscribeIncidentStreamOptions): () => void {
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
    onStateChange?.(attempt >= 2 ? 'fallback' : 'reconnecting');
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
      const response = await fetch(resolveStreamUrl(), {
        method: 'GET',
        headers,
        cache: 'no-store',
        signal: abortController.signal,
      });

      if (response.status === 403) {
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
            message: 'Session expired while listening to incident stream.',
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
      const decoder = new TextDecoder();
      let buffer = '';

      while (!stopped) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() ?? '';

        for (const block of blocks) {
          const event = parseSseBlock(block);
          if (!event) continue;
          if (event.id) {
            lastEventId = event.id;
          }
          onEvent(event);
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
