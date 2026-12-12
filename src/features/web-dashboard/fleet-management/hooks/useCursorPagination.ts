'use client';

import { useCallback, useState } from 'react';

export function useCursorPagination() {
  const [cursor, setCursor] = useState<string | undefined>();
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);

  const goToNext = useCallback(
    (nextCursor: string | null | undefined) => {
      if (!nextCursor) {
        return;
      }
      setCursorHistory((history) => [...history, cursor ?? '']);
      setCursor(nextCursor);
    },
    [cursor]
  );

  const goToPrevious = useCallback(() => {
    setCursorHistory((history) => {
      const previousCursor = history.at(-1);
      setCursor(previousCursor || undefined);
      return history.slice(0, -1);
    });
  }, []);

  const reset = useCallback(() => {
    setCursor(undefined);
    setCursorHistory([]);
  }, []);

  return {
    cursor,
    pageIndex: cursorHistory.length + 1,
    hasPrevious: cursorHistory.length > 0,
    goToNext,
    goToPrevious,
    reset,
  };
}
