import type {
  AiChatAnswerStatus,
  AiChatCitation,
  AiChatRun,
  AiChatSseFrame,
  AiChatTimelineTurn,
  AiToolCardState,
} from '@/types/ai-chat';

export function createEmptyTurn(params: {
  run_id: string;
  session_id: string;
  userMessage: string;
  contextIncidentId?: string | null;
  contextAssetRef?: string | null;
  createdAt?: string;
}): AiChatTimelineTurn {
  return {
    run_id: params.run_id,
    session_id: params.session_id,
    status: 'QUEUED',
    userMessage: params.userMessage,
    detectedIntent: null,
    thinkingText: '',
    thinkingStartedAtMs: null,
    thinkingDurationMs: null,
    toolCards: [],
    answerMarkdown: '',
    isStreamingAnswer: false,
    answerStatus: null,
    citations: [],
    missingData: [],
    error: null,
    contextIncidentId: params.contextIncidentId ?? null,
    contextAssetRef: params.contextAssetRef ?? null,
    createdAt: params.createdAt ?? new Date().toISOString(),
  };
}

function parseCitations(raw: unknown): AiChatCitation[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object' && !Array.isArray(item)
    )
    .map((item) => ({
      ...(typeof item.doc_id === 'string' ? { doc_id: item.doc_id } : {}),
      ...(typeof item.title === 'string' ? { title: item.title } : {}),
      ...(typeof item.source === 'string' ? { source: item.source } : {}),
      ...(typeof item.source_uri === 'string'
        ? { source_uri: item.source_uri }
        : {}),
    }));
}

function parseStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === 'string');
}

function parseAnswerStatus(raw: unknown): AiChatAnswerStatus | null {
  return raw === 'ok' || raw === 'degraded' || raw === 'abstain' ? raw : null;
}

function applyFrameToTurn(
  turn: AiChatTimelineTurn,
  frame: AiChatSseFrame
): AiChatTimelineTurn {
  const { event, payload, summary, timestamp } = frame;
  const frameMs = Date.parse(timestamp);

  switch (event) {
    case 'run.accepted':
      return turn;

    case 'run_start':
      return {
        ...turn,
        status: turn.status === 'QUEUED' ? 'RUNNING' : turn.status,
        detectedIntent:
          typeof payload.intent === 'string'
            ? payload.intent
            : turn.detectedIntent,
      };

    case 'turn_start':
      return {
        ...turn,
        status: turn.status === 'QUEUED' ? 'RUNNING' : turn.status,
      };

    case 'thinking.delta': {
      const delta = typeof payload.delta === 'string' ? payload.delta : '';
      if (!delta) return turn;
      const startedAt =
        turn.thinkingStartedAtMs ?? (Number.isFinite(frameMs) ? frameMs : null);
      const elapsed =
        startedAt !== null && Number.isFinite(frameMs)
          ? Math.max(0, frameMs - startedAt)
          : turn.thinkingDurationMs;
      return {
        ...turn,
        status: 'RUNNING',
        thinkingText: `${turn.thinkingText}${delta}`,
        thinkingStartedAtMs: startedAt,
        thinkingDurationMs: elapsed,
      };
    }

    case 'tool_start': {
      const tool =
        typeof payload.tool === 'string' ? payload.tool : 'read_only_tool';
      const callId =
        typeof payload.call_id === 'string' && payload.call_id.trim()
          ? payload.call_id
          : `${tool}-${turn.toolCards.length + 1}`;
      const argsPreview =
        payload.args_preview &&
        typeof payload.args_preview === 'object' &&
        !Array.isArray(payload.args_preview)
          ? (payload.args_preview as Record<string, unknown>)
          : {};
      if (turn.toolCards.some((card) => card.call_id === callId)) {
        return turn;
      }
      const nextCard: AiToolCardState = {
        call_id: callId,
        tool,
        status: 'running',
        args_preview: argsPreview,
        result_summary: summary,
        duration_ms: null,
        error_code: null,
      };
      return {
        ...turn,
        status: 'RUNNING',
        toolCards: [...turn.toolCards, nextCard],
      };
    }

    case 'tool_end': {
      const tool =
        typeof payload.tool === 'string' ? payload.tool : 'read_only_tool';
      const callId = typeof payload.call_id === 'string' ? payload.call_id : '';
      const ok = payload.ok !== false;
      const durationMs =
        typeof payload.duration_ms === 'number' &&
        Number.isFinite(payload.duration_ms)
          ? payload.duration_ms
          : null;
      const resultSummary =
        typeof payload.result_summary === 'string' &&
        payload.result_summary.trim()
          ? payload.result_summary
          : summary || (ok ? 'Hoàn tất' : 'Lỗi');
      const errorCode =
        typeof payload.error_code === 'string' ? payload.error_code : null;

      const idx = callId
        ? turn.toolCards.findIndex((c) => c.call_id === callId)
        : turn.toolCards.findIndex(
            (c) => c.tool === tool && c.status === 'running'
          );

      if (idx === -1) {
        return {
          ...turn,
          toolCards: [
            ...turn.toolCards,
            {
              call_id: callId || `${tool}-${turn.toolCards.length + 1}`,
              tool,
              status: ok ? 'done' : 'error',
              args_preview: {},
              result_summary: resultSummary,
              duration_ms: durationMs,
              error_code: errorCode,
            },
          ],
        };
      }

      const nextCards = turn.toolCards.slice();
      nextCards[idx] = {
        ...nextCards[idx],
        status: ok ? 'done' : 'error',
        result_summary: resultSummary,
        duration_ms: durationMs,
        error_code: errorCode,
      };
      return {
        ...turn,
        toolCards: nextCards,
      };
    }

    case 'answer.delta': {
      const delta = typeof payload.delta === 'string' ? payload.delta : '';
      if (!delta) return turn;
      return {
        ...turn,
        status: 'RUNNING',
        isStreamingAnswer: true,
        answerMarkdown: `${turn.answerMarkdown}${delta}`,
      };
    }

    case 'answer.final': {
      const finalAnswer =
        typeof payload.answer === 'string'
          ? payload.answer
          : turn.answerMarkdown;
      return {
        ...turn,
        status: 'COMPLETED',
        isStreamingAnswer: false,
        answerMarkdown: finalAnswer,
        detectedIntent:
          typeof payload.detected_intent === 'string'
            ? payload.detected_intent
            : turn.detectedIntent,
        answerStatus: parseAnswerStatus(payload.status) ?? 'ok',
        citations: parseCitations(payload.citations),
        missingData: parseStringArray(payload.missing_data),
        error: null,
      };
    }

    case 'run.failed': {
      const errMsg =
        typeof payload.error === 'string' && payload.error.trim()
          ? payload.error
          : summary || 'AI chat run failed';
      return {
        ...turn,
        status: 'FAILED',
        isStreamingAnswer: false,
        error: errMsg,
      };
    }

    default:
      return turn;
  }
}

export function applyAiChatSseFrame(
  turns: AiChatTimelineTurn[],
  frame: AiChatSseFrame
): AiChatTimelineTurn[] {
  if (!frame.run_id) {
    return turns;
  }
  const idx = turns.findIndex((t) => t.run_id === frame.run_id);
  if (idx === -1) {
    const created = createEmptyTurn({
      run_id: frame.run_id,
      session_id: frame.session_id,
      userMessage: '',
      createdAt: frame.timestamp,
    });
    return [...turns, applyFrameToTurn(created, frame)];
  }
  const next = turns.slice();
  next[idx] = applyFrameToTurn(next[idx], frame);
  return next;
}

export function hydrateTurnFromRun(run: AiChatRun): AiChatTimelineTurn {
  let turn = createEmptyTurn({
    run_id: run.run_id,
    session_id: run.session_id,
    userMessage: run.message,
    createdAt: run.created_at,
  });

  for (const ev of run.events) {
    turn = applyFrameToTurn(turn, {
      id: String(ev.seq),
      event: ev.event,
      seq: ev.seq,
      run_id: run.run_id,
      session_id: run.session_id,
      summary: ev.summary,
      payload: ev.payload,
      timestamp: ev.timestamp,
    });
  }

  return {
    ...turn,
    status: run.status,
    detectedIntent: run.detected_intent ?? turn.detectedIntent,
    answerMarkdown: run.answer ?? turn.answerMarkdown,
    error: run.error ?? turn.error,
    isStreamingAnswer: false,
    ...(run.response_payload
      ? {
          answerStatus:
            parseAnswerStatus(run.response_payload.status) ?? turn.answerStatus,
          citations:
            turn.citations.length > 0
              ? turn.citations
              : parseCitations(run.response_payload.citations),
          missingData:
            turn.missingData.length > 0
              ? turn.missingData
              : parseStringArray(run.response_payload.missing_data),
        }
      : {}),
  };
}
