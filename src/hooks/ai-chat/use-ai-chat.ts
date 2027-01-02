'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { aiChatService } from '@/services/ai-chat/ai-chat-service';
import { subscribeAiChatStream } from '@/services/ai-chat/ai-chat-stream';
import {
  applyAiChatSseFrame,
  createEmptyTurn,
  hydrateTurnFromRun,
} from '@/services/ai-chat/ai-chat-timeline-reducer';
import type {
  AiChatStreamConnectionState,
  AiChatTimelineTurn,
} from '@/types/ai-chat';

export interface SendAiChatParams {
  message: string;
  contextIncidentId?: string | null;
  contextAssetRef?: string | null;
}

export function useAiChat(enabled: boolean) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [turns, setTurns] = useState<AiChatTimelineTurn[]>([]);
  const [streamState, setStreamState] =
    useState<AiChatStreamConnectionState>('idle');
  const [lastCompletedAnnouncement, setLastCompletedAnnouncement] =
    useState('');
  const pendingContextRef = useRef<{
    incidentId: string | null;
    assetRef: string | null;
  }>({ incidentId: null, assetRef: null });

  const sessionsQuery = useQuery({
    queryKey: queryKeys.aiChat.sessions(),
    queryFn: () => aiChatService.listSessions(),
    enabled,
    staleTime: 15_000,
    retry: 1,
  });

  // Subscribe to session-scoped SSE whenever a session is active and drawer is open.
  useEffect(() => {
    if (!enabled || !sessionId) {
      return undefined;
    }

    return subscribeAiChatStream({
      sessionId,
      onStateChange: setStreamState,
      onEvent: (frame) => {
        setTurns((prev) => applyAiChatSseFrame(prev, frame));
        if (frame.event === 'answer.final') {
          setLastCompletedAnnouncement('AI SRE response completed.');
          void queryClient.invalidateQueries({
            queryKey: queryKeys.aiChat.sessions(),
          });
        } else if (frame.event === 'run.failed') {
          setLastCompletedAnnouncement('AI SRE response failed.');
        }
      },
    });
  }, [enabled, sessionId]);

  const hydrateLatestRun = useCallback(async (lastRunId: string | null) => {
    if (!lastRunId) {
      setTurns([]);
      return;
    }
    try {
      const run = await aiChatService.getRun(lastRunId);
      setTurns([hydrateTurnFromRun(run)]);
    } catch {
      setTurns([]);
    }
  }, []);

  const selectSession = useCallback(
    async (nextSessionId: string) => {
      setSessionId(nextSessionId);
      setStreamState('connecting');
      const target = sessionsQuery.data?.find(
        (s) => s.session_id === nextSessionId
      );
      await hydrateLatestRun(target?.last_run_id ?? null);
    },
    [hydrateLatestRun, sessionsQuery.data]
  );

  const startNewChat = useCallback(() => {
    setSessionId(null);
    setTurns([]);
    setStreamState('idle');
    setLastCompletedAnnouncement('');
  }, []);

  const sendMutation = useMutation({
    mutationFn: async (params: SendAiChatParams) => {
      pendingContextRef.current = {
        incidentId: params.contextIncidentId ?? null,
        assetRef: params.contextAssetRef ?? null,
      };
      const contextHints: Record<string, unknown> = {};
      if (params.contextIncidentId) {
        contextHints.incident_id = params.contextIncidentId;
      }
      if (params.contextAssetRef) {
        contextHints.asset_ref = params.contextAssetRef;
      }
      return aiChatService.submitChat({
        ...(sessionId ? { session_id: sessionId } : {}),
        message: params.message,
        ...(Object.keys(contextHints).length > 0
          ? { context_hints: contextHints }
          : {}),
      });
    },
    onSuccess: (res, params) => {
      if (!sessionId || sessionId !== res.session_id) {
        setSessionId(res.session_id);
      }
      setTurns((prev) => {
        if (prev.some((t) => t.run_id === res.run_id)) {
          return prev;
        }
        return [
          ...prev,
          createEmptyTurn({
            run_id: res.run_id,
            session_id: res.session_id,
            userMessage: params.message,
            contextIncidentId: pendingContextRef.current.incidentId,
            contextAssetRef: pendingContextRef.current.assetRef,
          }),
        ];
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.aiChat.sessions(),
      });
    },
    onError: (err) => {
      const msg =
        err instanceof Error ? err.message : 'Unable to send prompt to AI SRE.';
      toast.error(msg);
    },
  });

  return {
    sessions: sessionsQuery.data ?? [],
    isLoadingSessions: sessionsQuery.isLoading,
    sessionId,
    turns,
    streamState,
    isSending: sendMutation.isPending,
    lastCompletedAnnouncement,
    sendMessage: sendMutation.mutateAsync,
    selectSession,
    startNewChat,
  };
}
