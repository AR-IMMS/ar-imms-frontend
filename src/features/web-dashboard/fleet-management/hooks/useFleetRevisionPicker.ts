'use client';

import { useMemo } from 'react';
import {
  useFleetRevisionQuery,
  useInfiniteFleetRevisionListQuery,
} from '@/hooks/fleet/use-fleet-config-queries';
import type {
  FleetRevisionSource,
  FleetRevisionSummary,
} from '@/types/fleet-config';
import { isFleetUuid } from '../components/shared/fleet-actor-identity';
import { FLEET_REVISION_PICKER_LIMIT } from '../lib/fleet-ui-constants';
import { formatComponentRef } from '../lib/fleet-utils';

interface UseFleetRevisionPickerOptions {
  search: string;
  source?: FleetRevisionSource | 'ALL';
  selectedRevisionId?: string;
  enabled?: boolean;
}

/**
 * Shared revision picker data source supporting infinite cursor loading (`50`/page),
 * exact UUID server lookup, and pinning a pre-selected revision from outside page 1.
 */
export function useFleetRevisionPicker({
  search,
  source = 'ALL',
  selectedRevisionId = '',
  enabled = true,
}: UseFleetRevisionPickerOptions) {
  const listQuery = useInfiniteFleetRevisionListQuery(
    {
      limit: FLEET_REVISION_PICKER_LIMIT,
      ...(source !== 'ALL' ? { source } : {}),
    },
    enabled
  );

  const baseRevisions = useMemo(() => {
    const map = new Map<string, FleetRevisionSummary>();
    for (const page of listQuery.data?.pages ?? []) {
      for (const rev of page.data) {
        if (!map.has(rev.revision_id)) {
          map.set(rev.revision_id, rev);
        }
      }
    }
    return Array.from(map.values());
  }, [listQuery.data?.pages]);

  const trimmedSearch = search.trim();
  const exactUuid = isFleetUuid(trimmedSearch) ? trimmedSearch : '';
  const hasExactInList =
    Boolean(exactUuid) &&
    baseRevisions.some(
      (rev) => rev.revision_id.toLowerCase() === exactUuid.toLowerCase()
    );
  const exactQuery = useFleetRevisionQuery(
    exactUuid,
    Boolean(enabled && exactUuid && !hasExactInList)
  );

  const hasSelectedInList =
    Boolean(selectedRevisionId) &&
    baseRevisions.some((rev) => rev.revision_id === selectedRevisionId);
  const selectedQuery = useFleetRevisionQuery(
    selectedRevisionId,
    Boolean(enabled && selectedRevisionId && !hasSelectedInList)
  );

  const revisions = useMemo(() => {
    const merged = [...baseRevisions];
    const selectedDetail = selectedQuery.data?.data;
    if (
      selectedDetail &&
      !merged.some((rev) => rev.revision_id === selectedDetail.revision_id)
    ) {
      merged.unshift(selectedDetail);
    }
    const exactDetail = exactQuery.data?.data;
    if (
      exactDetail &&
      !merged.some((rev) => rev.revision_id === exactDetail.revision_id)
    ) {
      merged.unshift(exactDetail);
    }
    return merged;
  }, [baseRevisions, exactQuery.data?.data, selectedQuery.data?.data]);

  const filteredRevisions = useMemo(() => {
    const term = trimmedSearch.toLowerCase();
    if (!term) {
      return revisions;
    }
    return revisions.filter(
      (rev) =>
        rev.revision_id.toLowerCase().includes(term) ||
        rev.sha256.toLowerCase().includes(term) ||
        (rev.description ?? '').toLowerCase().includes(term) ||
        rev.required_components.some((comp) =>
          formatComponentRef(comp).toLowerCase().includes(term)
        )
    );
  }, [revisions, trimmedSearch]);

  return {
    revisions,
    filteredRevisions,
    isLoading: listQuery.isLoading,
    hasNextPage: Boolean(listQuery.hasNextPage),
    isFetchingNextPage: listQuery.isFetchingNextPage,
    fetchNextPage: () => void listQuery.fetchNextPage(),
  };
}
