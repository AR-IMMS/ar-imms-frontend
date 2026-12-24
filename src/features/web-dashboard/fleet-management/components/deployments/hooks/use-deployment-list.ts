'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  useFleetDeploymentListQuery,
  useFleetDeploymentQuery,
} from '@/hooks/fleet/use-fleet-rollout-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  FleetDeploymentStatus,
  FleetDeploymentSummary,
} from '@/types/fleet-rollout';
import { useCursorPagination } from '../../../hooks/useCursorPagination';
import { FLEET_DEPLOYMENTS_PAGE_LIMIT } from '../../../lib/fleet-constants';
import { toDeploymentSummaryRow } from '../../../lib/fleet-deployment-utils';
import { FLEET_SEARCH_DEBOUNCE_MS } from '../../../lib/fleet-ui-constants';
import { isFleetUuid } from '../../shared/fleet-actor-identity';

const EMPTY_DEPLOYMENTS: FleetDeploymentSummary[] = [];

export function useDeploymentList(
  canReadFleet: boolean,
  configNameById?: ReadonlyMap<string, string>
) {
  const [statusFilter, setStatusFilter] = useState<
    FleetDeploymentStatus | 'ALL'
  >('ALL');
  const [searchValue, setSearchValue] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(searchValue.trim()),
      FLEET_SEARCH_DEBOUNCE_MS
    );
    return () => window.clearTimeout(timer);
  }, [searchValue]);

  const { cursor, pageIndex, hasPrevious, goToNext, goToPrevious, reset } =
    useCursorPagination();

  const isExactUuidLookup = isFleetUuid(debouncedSearch);
  const listParams = useMemo(
    () => ({
      limit: FLEET_DEPLOYMENTS_PAGE_LIMIT,
      ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
      ...(cursor ? { cursor } : {}),
    }),
    [cursor, statusFilter]
  );

  const listQuery = useFleetDeploymentListQuery(
    listParams,
    canReadFleet && !isExactUuidLookup,
    { pollWhileAnyInProgress: true }
  );
  const exactQuery = useFleetDeploymentQuery(
    debouncedSearch,
    canReadFleet && isExactUuidLookup
  );

  const deployments = listQuery.data?.data ?? EMPTY_DEPLOYMENTS;
  const nextCursor = listQuery.data?.pagination.next_cursor;

  const visibleDeployments = useMemo(() => {
    if (isExactUuidLookup) {
      const exact = exactQuery.data?.data;
      if (!exact) {
        return EMPTY_DEPLOYMENTS;
      }
      if (statusFilter !== 'ALL' && exact.status !== statusFilter) {
        return EMPTY_DEPLOYMENTS;
      }
      return [toDeploymentSummaryRow(exact)];
    }

    const query = debouncedSearch.toLowerCase();
    if (!query) {
      return deployments;
    }

    return deployments.filter((item) => {
      const configName = item.config_id
        ? (configNameById?.get(item.config_id) ?? '')
        : '';
      return (
        item.deployment_id.toLowerCase().includes(query) ||
        item.revision_id.toLowerCase().includes(query) ||
        (item.revision_hash ?? '').toLowerCase().includes(query) ||
        (item.created_by ?? '').toLowerCase().includes(query) ||
        configName.toLowerCase().includes(query)
      );
    });
  }, [
    configNameById,
    debouncedSearch,
    deployments,
    exactQuery.data?.data,
    isExactUuidLookup,
    statusFilter,
  ]);

  const isNotFoundExact =
    isExactUuidLookup &&
    exactQuery.isError &&
    isApiError(exactQuery.error) &&
    exactQuery.error.status === 404;

  return {
    statusFilter,
    setStatusFilter,
    searchValue,
    setSearchValue,
    isExactUuidLookup,
    visibleDeployments,
    tableLoading: isExactUuidLookup
      ? exactQuery.isLoading
      : listQuery.isLoading || listQuery.isPlaceholderData,
    tableError: isExactUuidLookup
      ? exactQuery.isError && !isNotFoundExact
      : listQuery.isError,
    tableErrorObj: isExactUuidLookup ? exactQuery.error : listQuery.error,
    tableFetching: isExactUuidLookup
      ? exactQuery.isFetching
      : listQuery.isFetching,
    retry: () =>
      void (isExactUuidLookup ? exactQuery.refetch() : listQuery.refetch()),
    pagination: {
      pageIndex,
      hasPrevious,
      nextCursor,
      goToNext,
      goToPrevious,
      reset,
      isFetching: listQuery.isFetching,
      isError: listQuery.isError,
    },
  };
}
