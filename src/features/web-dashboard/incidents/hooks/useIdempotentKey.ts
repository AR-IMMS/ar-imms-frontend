'use client';

import { useCallback, useRef } from 'react';
import { createIdempotencyKey } from '../lib/incident-formatters';

/**
 * Caches one Idempotency-Key per action + payload signature so safe user retries
 * reuse the same key, while distinct inputs receive a fresh key.
 */
export function useIdempotentKey() {
  const ref = useRef<{ signature: string; key: string } | null>(null);

  const getKeyFor = useCallback((signature: string): string => {
    if (ref.current && ref.current.signature === signature) {
      return ref.current.key;
    }
    const nextKey = createIdempotencyKey();
    ref.current = { signature, key: nextKey };
    return nextKey;
  }, []);

  const resetKey = useCallback(() => {
    ref.current = null;
  }, []);

  return { getKeyFor, resetKey };
}
