'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  useFleetRevisionListQuery,
  useFleetRevisionQuery,
} from '@/hooks/fleet/use-fleet-config-queries';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { fleetConfigService } from '@/services/fleet-config/fleet-config-service';
import type {
  FleetRevisionSource,
  FleetRevisionSummary,
} from '@/types/fleet-config';
import { useCursorPagination } from '../../../hooks/useCursorPagination';
import { useFleetStore } from '../../../hooks/useFleetStore';
import { parseRawYamlToComposerGraph } from '../../../lib/fleet-composer-yaml-import';
import { injectYamlHeaderComment } from '../../../lib/fleet-yaml-metadata';
import { FLEET_REVISIONS_PAGE_LIMIT } from '../../../lib/fleet-constants';
import { FLEET_SEARCH_DEBOUNCE_MS } from '../../../lib/fleet-ui-constants';
import { formatComponentRef } from '../../../lib/fleet-utils';
import { isFleetUuid } from '../../shared/fleet-actor-identity';

const EMPTY_REVISIONS: FleetRevisionSummary[] = [];

export function useRevisionLibrary(canReadFleet: boolean) {
  const [source, setSource] = useState<FleetRevisionSource | 'ALL'>('ALL');
  const [searchValue, setSearchValue] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [cloningId, setCloningId] = useState<string | null>(null);
  const [cloneError, setCloneError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(searchValue.trim()),
      FLEET_SEARCH_DEBOUNCE_MS
    );
    return () => window.clearTimeout(timer);
  }, [searchValue]);

  const { cursor, pageIndex, hasPrevious, goToNext, goToPrevious, reset } =
    useCursorPagination();
  const openRawYamlModal = useFleetStore((s) => s.openRawYamlModal);
  const openComposerModal = useFleetStore((s) => s.openComposerModal);

  const isExactUuidLookup = isFleetUuid(debouncedSearch);
  const params = useMemo(
    () => ({
      limit: FLEET_REVISIONS_PAGE_LIMIT,
      ...(source !== 'ALL' ? { source } : {}),
      ...(cursor ? { cursor } : {}),
    }),
    [cursor, source]
  );

  const revisionsQuery = useFleetRevisionListQuery(
    params,
    canReadFleet && !isExactUuidLookup
  );
  const exactRevisionQuery = useFleetRevisionQuery(
    debouncedSearch,
    canReadFleet && isExactUuidLookup
  );

  const revisions = revisionsQuery.data?.data ?? EMPTY_REVISIONS;
  const nextCursor = revisionsQuery.data?.pagination.next_cursor;

  const visibleRevisions = useMemo(() => {
    if (isExactUuidLookup) {
      const exact = exactRevisionQuery.data?.data;
      if (!exact || (source !== 'ALL' && exact.source !== source)) {
        return EMPTY_REVISIONS;
      }
      return [exact];
    }

    const query = debouncedSearch.toLowerCase();
    if (!query) {
      return revisions;
    }
    return revisions.filter((rev) => {
      const components = rev.required_components
        .map(formatComponentRef)
        .join(' ')
        .toLowerCase();
      return (
        (rev.name ?? '').toLowerCase().includes(query) ||
        rev.revision_id.toLowerCase().includes(query) ||
        rev.sha256.toLowerCase().includes(query) ||
        (rev.description ?? '').toLowerCase().includes(query) ||
        components.includes(query)
      );
    });
  }, [
    debouncedSearch,
    exactRevisionQuery.data?.data,
    isExactUuidLookup,
    revisions,
    source,
  ]);

  const isNotFoundExact =
    isExactUuidLookup &&
    exactRevisionQuery.isError &&
    isApiError(exactRevisionQuery.error) &&
    exactRevisionQuery.error.status === 404;

  async function fetchFullRevision(revisionId: string) {
    return queryClient.fetchQuery({
      queryKey: queryKeys.fleetConfig.revisions.detail(revisionId),
      queryFn: () => fleetConfigService.getRevision(revisionId),
    });
  }

  async function handleCloneRaw(revision: FleetRevisionSummary) {
    setCloneError(null);
    setCloningId(revision.revision_id);
    try {
      const detail = await fetchFullRevision(revision.revision_id);
      openRawYamlModal({
        initialYaml: injectYamlHeaderComment(detail.data.raw_yaml, {
          mode: 'clone',
          revisionId: detail.data.revision_id,
          sha256: detail.data.sha256,
          source: detail.data.source,
        }),
        ...(detail.data.description
          ? { initialDescription: detail.data.description }
          : {}),
        sourceNote: `Cloned from revision ${revision.revision_id.slice(0, 8)}. Saving creates a new immutable revision.`,
      });
    } catch (error) {
      setCloneError(
        isApiError(error)
          ? error.message
          : 'Unable to load full revision YAML for cloning.'
      );
    } finally {
      setCloningId(null);
    }
  }

  async function handleCloneToComposer(revision: FleetRevisionSummary) {
    setCloneError(null);
    setCloningId(revision.revision_id);
    try {
      const detail = await fetchFullRevision(revision.revision_id);
      const parsed = parseRawYamlToComposerGraph(detail.data.raw_yaml);
      if (!parsed.ok) {
        setCloneError(parsed.error);
        return;
      }
      openComposerModal({
        initialGraph: parsed.data.graph,
        initialPreservedBlocks: parsed.data.preservedRawBlocks,
        ...(detail.data.description
          ? { initialDescription: detail.data.description }
          : {}),
        sourceNote: `Cloned from revision ${revision.revision_id.slice(0, 8)}. Validate (Dry Run) before saving a new immutable revision.`,
        omittedWarnings: parsed.data.omittedWarnings,
      });
    } catch (error) {
      setCloneError(
        isApiError(error)
          ? error.message
          : 'Unable to load revision YAML for Visual Composer.'
      );
    } finally {
      setCloningId(null);
    }
  }

  return {
    source,
    setSource,
    searchValue,
    setSearchValue,
    clearSearch: () => {
      setSearchValue('');
      setDebouncedSearch('');
    },
    isExactUuidLookup,
    visibleRevisions,
    cloningId,
    cloneError,
    handleCloneRaw,
    handleCloneToComposer,
    tableLoading: isExactUuidLookup
      ? exactRevisionQuery.isLoading
      : revisionsQuery.isLoading || revisionsQuery.isPlaceholderData,
    tableError: isExactUuidLookup
      ? exactRevisionQuery.isError && !isNotFoundExact
      : revisionsQuery.isError,
    tableErrorObj: isExactUuidLookup
      ? exactRevisionQuery.error
      : revisionsQuery.error,
    tableFetching: isExactUuidLookup
      ? exactRevisionQuery.isFetching
      : revisionsQuery.isFetching,
    retry: () =>
      void (isExactUuidLookup
        ? exactRevisionQuery.refetch()
        : revisionsQuery.refetch()),
    pagination: {
      pageIndex,
      hasPrevious,
      nextCursor,
      goToNext,
      goToPrevious,
      reset,
      isFetching: revisionsQuery.isFetching,
      isError: revisionsQuery.isError,
    },
  };
}
