'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import { authService } from '@/services/identity/auth-service';
import { clearAuthState } from '@/lib/auth/browser-session';
import { useAuthStore } from '@/stores/auth-store';

const PRESENCE_HEARTBEAT_INTERVAL_MS = 40_000;

export function usePresenceHeartbeat() {
  const accessToken = useAuthStore((state) => state.accessToken);

  useEffect(() => {
    if (!accessToken) return;

    let active = true;
    let requestInFlight = false;
    let failureReported = false;
    let intervalId: number | null = null;

    function stopHeartbeat() {
      active = false;
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }

    async function renewHeartbeat() {
      if (!active || requestInFlight) return;
      requestInFlight = true;

      try {
        await authService.renewPresenceHeartbeat();
        failureReported = false;
      } catch (error: unknown) {
        if (!active) return;

        if (getErrorStatus(error) === 401) {
          stopHeartbeat();
          if (useAuthStore.getState().accessToken) {
            clearAuthState();
          }
          return;
        }

        if (!failureReported) {
          toast.error('Presence could not be renewed. Retrying automatically.');
          failureReported = true;
        }
      } finally {
        requestInFlight = false;
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        void renewHeartbeat();
      }
    }

    intervalId = window.setInterval(
      () => void renewHeartbeat(),
      PRESENCE_HEARTBEAT_INTERVAL_MS
    );
    document.addEventListener('visibilitychange', handleVisibilityChange);
    void renewHeartbeat();

    return stopHeartbeat;
  }, [accessToken]);
}

function getErrorStatus(error: unknown): number | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number'
  ) {
    return error.status;
  }

  return null;
}
