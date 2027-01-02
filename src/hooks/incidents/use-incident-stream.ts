'use client';

import { useEffect, useState } from 'react';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { subscribeIncidentStream } from '@/services/incidents/incident-stream';
import {
  isHeartbeatSseEvent,
  shouldInvalidateAlertsForSseEvent,
} from '@/services/incidents/incident-stream-parser';
import type {
  IncidentSseEvent,
  IncidentStreamConnectionState,
} from '@/types/incident';

const MAX_RECENT_SSE_EVENTS = 15;

export function useIncidentEventStream(
  enabled = true,
  filterIncidentId?: string | null
) {
  const [connectionState, setConnectionState] =
    useState<IncidentStreamConnectionState>(enabled ? 'connecting' : 'closed');
  const [lastEventAt, setLastEventAt] = useState<string | null>(null);
  const [lastHeartbeatAt, setLastHeartbeatAt] = useState<string | null>(null);
  const [recentEvents, setRecentEvents] = useState<IncidentSseEvent[]>([]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const unsubscribe = subscribeIncidentStream({
      onStateChange: setConnectionState,
      onEvent: (event) => {
        if (isHeartbeatSseEvent(event)) {
          setLastHeartbeatAt(event.receivedAt);
          return;
        }

        setLastEventAt(event.receivedAt);
        if (!filterIncidentId || event.incident_id === filterIncidentId) {
          setRecentEvents((prev) =>
            [event, ...prev].slice(0, MAX_RECENT_SSE_EVENTS)
          );
        }

        void queryClient.invalidateQueries({
          queryKey: queryKeys.incidents.all,
        });
        if (event.incident_id) {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.incidents.detail(event.incident_id),
          });
        }
        if (shouldInvalidateAlertsForSseEvent(event.event)) {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.monitoringAlerts.all,
          });
        }
      },
    });

    return () => {
      unsubscribe();
    };
  }, [enabled, filterIncidentId]);

  const effectiveConnectionState: IncidentStreamConnectionState = enabled
    ? connectionState
    : 'closed';

  return {
    connectionState: effectiveConnectionState,
    isFallbackPolling:
      enabled &&
      (effectiveConnectionState === 'fallback' ||
        effectiveConnectionState === 'reconnecting'),
    lastEventAt,
    lastHeartbeatAt,
    recentEvents,
  };
}
