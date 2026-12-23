'use client';

import { useEffect, useState } from 'react';
import {
  useFleetAgentQuery,
  useFleetAgentRuntimeQuery,
} from '@/hooks/fleet/use-fleet-inventory-queries';

const REVOCATION_SYNC_POLL_MS = 2_000;
const REVOCATION_SYNC_TIMEOUT_MS = 30_000;

export function useAgentRevocationSync(agentId: string) {
  const [revokedTriggered, setRevokedTriggered] = useState(false);
  const [syncTimedOut, setSyncTimedOut] = useState(false);

  const agentQuery = useFleetAgentQuery(agentId, true, {
    refetchInterval: (query) => {
      if (syncTimedOut) {
        return false;
      }
      const data = query.state.data?.data;
      const isRevoked = data?.trust_status === 'REVOKED';
      const awaiting =
        revokedTriggered ||
        data?.asset_association?.association_status === 'REVOKED';
      return awaiting && !isRevoked ? REVOCATION_SYNC_POLL_MS : false;
    },
  });

  const agent = agentQuery.data?.data;

  const runtimeQuery = useFleetAgentRuntimeQuery(agentId, true, {
    refetchInterval: (query) => {
      if (syncTimedOut || query.state.status === 'error') {
        return false;
      }
      const isLive = query.state.data?.data.live;
      if (isLive !== true) {
        return false;
      }
      const awaiting =
        revokedTriggered ||
        agent?.asset_association?.association_status === 'REVOKED' ||
        agent?.trust_status === 'REVOKED';
      return awaiting ? REVOCATION_SYNC_POLL_MS : false;
    },
  });

  const runtime = runtimeQuery.data?.data;
  const isRuntimeDisconnected = runtime ? !runtime.live : runtimeQuery.isError;
  const isAgentRevocationSynced =
    agent?.trust_status === 'REVOKED' && isRuntimeDisconnected;
  const isAwaitingRevocationSync =
    !isAgentRevocationSynced &&
    (revokedTriggered ||
      agent?.asset_association?.association_status === 'REVOKED');
  const isRevocationPolling = isAwaitingRevocationSync && !syncTimedOut;

  useEffect(() => {
    if (!isRevocationPolling) {
      return;
    }

    const timer = window.setTimeout(() => {
      setSyncTimedOut(true);
    }, REVOCATION_SYNC_TIMEOUT_MS);

    return () => window.clearTimeout(timer);
  }, [isRevocationPolling]);

  function markRevoked() {
    setRevokedTriggered(true);
    setSyncTimedOut(false);
  }

  function retrySync() {
    setSyncTimedOut(false);
    void agentQuery.refetch();
    void runtimeQuery.refetch();
  }

  return {
    agentQuery,
    runtimeQuery,
    agent,
    runtime,
    isAwaitingRevocationSync,
    isRevocationPolling,
    syncTimedOut,
    markRevoked,
    retrySync,
  };
}
