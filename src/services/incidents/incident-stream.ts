import { handleAuthError } from '@/lib/auth/auth-handlers';
import { INCIDENT_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import { isRecord } from '@/lib/utils/parseProblemResponse';
import { useAuthStore } from '@/stores/auth-store';
import type {
  IncidentSseEvent,
  IncidentStreamConnectionState,
} from '@/types/incident';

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

function parseSseBlock(block: string): IncidentSseEvent | null {
  const lines = block.split(/\r?\n/);
  let id: string | null = null;
  let eventName = 'message';
  const dataLines: string[] = [];

  for (const rawLine of lines) {
    if (!rawLine || rawLine.startsWith(':')) {
      continue;
    }
    const colonIndex = rawLine.indexOf(':');
    const field = colonIndex === -1 ? rawLine : rawLine.slice(0, colonIndex);
    const rawValue =
      colonIndex === -1 ? '' : rawLine.slice(colonIndex + 1).replace(/^ /, '');

    if (field === 'id') {
      id = rawValue;
    } else if (field === 'event') {
      eventName = rawValue || 'message';
    } else if (field === 'data') {
      dataLines.push(rawValue);
    }
  }

  if (dataLines.length === 0 && !id && eventName === 'message') {
    return null;
  }

  const rawData = dataLines.join('\n');
  let parsed: Record<string, unknown> | null = null;
  if (rawData) {
    try {
      const candidate: unknown = JSON.parse(rawData);
      if (isRecord(candidate)) {
        parsed = candidate;
      }
    } catch {
      parsed = null;
    }
  }

  return {
    id,
    event: eventName,
    incident_id:
      parsed && typeof parsed.incident_id === 'string'
        ? parsed.incident_id
        : null,
    status:
      parsed && typeof parsed.status === 'string' ? parsed.status : undefined,
    severity:
      parsed && typeof parsed.severity === 'string'
        ? parsed.severity
        : undefined,
    occurred_at:
      parsed && typeof parsed.occurred_at === 'string'
        ? parsed.occurred_at
        : undefined,
    rawData,
    receivedAt: new Date().toISOString(),
  };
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

      if (response.status === 401 && allowAuthRetry) {
        await handleAuthError({
          status: 401,
          code: 'UNAUTHORIZED',
          message: 'Session expired while listening to incident stream.',
        });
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
    stopped = true;
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
    }
    abortController.abort();
    onStateChange?.('closed');
  };
}
