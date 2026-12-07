import { toast } from 'sonner';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { isApiError } from '@/lib/utils/parseProblemResponse';

export const STRONG_ETAG_REGEX = /^"(0|[1-9][0-9]*)"$/;

/** Formats a numeric Room layout revision as a strong HTTP ETag. */
export function formatRoomEtag(revision: number): string {
  return `"${revision}"`;
}

/**
 * Extracts a strong Room ETag from response headers, falling back to the
 * numeric `layout_revision` body field when CORS omits the `ETag` header.
 */
export function extractRoomEtag(
  headers?: Headers | null,
  layoutRevision?: number
): string | null {
  const headerEtag = headers?.get('etag')?.trim();
  if (headerEtag && STRONG_ETAG_REGEX.test(headerEtag)) {
    return headerEtag;
  }

  if (
    typeof layoutRevision === 'number' &&
    Number.isInteger(layoutRevision) &&
    layoutRevision >= 0
  ) {
    return formatRoomEtag(layoutRevision);
  }

  return null;
}

/** Extracts `ETag-Source` header (cross-Room moves) when exposed by CORS/proxy. */
export function extractSourceRoomEtag(headers?: Headers | null): string | null {
  const sourceEtag = headers?.get('etag-source')?.trim();
  if (sourceEtag && STRONG_ETAG_REGEX.test(sourceEtag)) {
    return sourceEtag;
  }
  return null;
}

/** Maps `layout_revisions` from a rack layout mutation into Room ETag entries. */
export function extractLayoutRevisionsMap(
  revisions?: Array<{ room_id: string; revision: number }>
): Record<string, string> {
  if (!Array.isArray(revisions) || revisions.length === 0) {
    return {};
  }

  const mapped: Record<string, string> = {};
  for (const entry of revisions) {
    const roomId = entry?.room_id?.trim();
    if (
      roomId &&
      typeof entry.revision === 'number' &&
      Number.isInteger(entry.revision) &&
      entry.revision >= 0
    ) {
      mapped[roomId] = formatRoomEtag(entry.revision);
    }
  }

  return mapped;
}

export function isLayoutConflictError(error: unknown): boolean {
  return isApiError(error) && (error.status === 412 || error.status === 428);
}

export function isConflictError(error: unknown): boolean {
  return isApiError(error) && error.status === 409;
}

export function isRoomRetiredError(error: unknown): boolean {
  return isConflictError(error);
}

export function isNodeLifecyclePendingError(error: unknown): boolean {
  return isApiError(error) && error.status === 503;
}

/** Invalidates both the Room detail and Room map queries for unique non-empty IDs. */
export async function invalidateRoomLayoutQueries(
  roomIds: Array<string | null | undefined>
): Promise<void> {
  const uniqueRoomIds = Array.from(
    new Set(
      roomIds
        .map((id) => id?.trim() ?? '')
        .filter((id): id is string => id.length > 0)
    )
  );

  if (uniqueRoomIds.length === 0) {
    return;
  }

  await Promise.all(
    uniqueRoomIds.flatMap((roomId) => [
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.roomMap(roomId),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.room(roomId),
      }),
    ])
  );
}

/**
 * Handles 412/428 Room layout precondition conflicts by refreshing affected
 * Rooms and showing a warning toast. Returns true if the error was handled.
 */
export function handleRoomLayoutConflict(
  error: unknown,
  roomIds: Array<string | null | undefined>,
  customMessage?: string
): boolean {
  if (!isLayoutConflictError(error)) {
    return false;
  }

  void invalidateRoomLayoutQueries(roomIds);
  toast.warning(
    customMessage ??
      'Room layout was updated in another session. Refreshing latest map...'
  );
  return true;
}
