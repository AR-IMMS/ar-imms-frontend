import type { AiChatSseFrame } from '@/types/ai-chat';

export function parseAiChatSseBlock(block: string): AiChatSseFrame | null {
  const lines = block.split(/\r?\n/);
  let id: string | null = null;
  let eventName = '';
  const dataLines: string[] = [];

  for (const line of lines) {
    if (line.length === 0 || line.startsWith(':')) {
      continue;
    }
    if (line.startsWith('id:')) {
      const rawId = line.slice(3).trim();
      id = rawId.length > 0 ? rawId : null;
    } else if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).replace(/^ /, ''));
    }
  }

  if (dataLines.length === 0) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(dataLines.join('\n'));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  const obj = parsed as Record<string, unknown>;
  const resolvedEvent =
    eventName || (typeof obj.event === 'string' ? obj.event.trim() : '');
  if (!resolvedEvent || resolvedEvent === 'heartbeat') {
    return null;
  }

  const rawSeq = obj.seq;
  const seq =
    typeof rawSeq === 'number' && Number.isFinite(rawSeq) ? rawSeq : null;

  return {
    id,
    event: resolvedEvent,
    seq,
    run_id: typeof obj.run_id === 'string' ? obj.run_id : '',
    session_id: typeof obj.session_id === 'string' ? obj.session_id : '',
    summary: typeof obj.summary === 'string' ? obj.summary : '',
    payload:
      obj.payload &&
      typeof obj.payload === 'object' &&
      !Array.isArray(obj.payload)
        ? (obj.payload as Record<string, unknown>)
        : {},
    timestamp:
      typeof obj.timestamp === 'string'
        ? obj.timestamp
        : new Date().toISOString(),
  };
}
