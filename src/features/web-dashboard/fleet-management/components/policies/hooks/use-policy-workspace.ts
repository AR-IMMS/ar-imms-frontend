'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  useDeleteFleetPolicyMutation,
  useUpdateFleetPolicyMutation,
} from '@/hooks/fleet/use-fleet-rollout-mutations';
import { useFleetPolicyListQuery } from '@/hooks/fleet/use-fleet-rollout-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  FleetPolicySummaryItem,
  FleetPolicyView,
} from '@/types/fleet-rollout';
import { useCursorPagination } from '../../../hooks/useCursorPagination';
import {
  FLEET_MAX_PAGE_LIMIT,
  FLEET_POLICIES_PAGE_LIMIT,
} from '../../../lib/fleet-constants';
import { formatSelectorEntries } from '../../../lib/fleet-policy-utils';
import {
  FLEET_SEARCH_DEBOUNCE_MS,
  type FleetPolicyEnabledFilter,
} from '../../../lib/fleet-ui-constants';

const EMPTY_POLICIES: FleetPolicySummaryItem[] = [];

export function usePolicyWorkspace(canReadFleet: boolean) {
  const [enabledFilter, setEnabledFilter] = useState<
    FleetPolicyEnabledFilter | 'ALL'
  >('ALL');
  const [overriddenOnly, setOverriddenOnly] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(searchValue.trim()),
      FLEET_SEARCH_DEBOUNCE_MS
    );
    return () => window.clearTimeout(timer);
  }, [searchValue]);

  const { cursor, pageIndex, hasPrevious, goToNext, goToPrevious, reset } =
    useCursorPagination();

  const queryParams = useMemo(
    () => ({
      limit: FLEET_POLICIES_PAGE_LIMIT,
      ...(enabledFilter !== 'ALL'
        ? { enabled: enabledFilter === 'ENABLED' }
        : {}),
      ...(cursor ? { cursor } : {}),
    }),
    [cursor, enabledFilter]
  );

  const listQuery = useFleetPolicyListQuery(queryParams, canReadFleet);
  const allPoliciesQuery = useFleetPolicyListQuery(
    { limit: FLEET_MAX_PAGE_LIMIT },
    canReadFleet
  );
  const updateMutation = useUpdateFleetPolicyMutation();
  const deleteMutation = useDeleteFleetPolicyMutation();

  const items = listQuery.data?.data ?? EMPTY_POLICIES;
  const allPolicies = allPoliciesQuery.data?.data ?? items;
  const nextCursor = listQuery.data?.pagination.next_cursor;

  const overriddenPolicyCount = useMemo(
    () =>
      allPolicies.filter((item) => item.overridden_warning_count > 0).length,
    [allPolicies]
  );

  const totalOverriddenWarningCount = useMemo(
    () =>
      allPolicies.reduce((sum, item) => sum + item.overridden_warning_count, 0),
    [allPolicies]
  );

  const visibleItems = useMemo(() => {
    const term = debouncedSearch.toLowerCase();
    return items.filter((item) => {
      if (overriddenOnly && item.overridden_warning_count === 0) {
        return false;
      }
      if (!term) {
        return true;
      }
      const selectorText = formatSelectorEntries(item.policy.selector)
        .map((pair) => `${pair.key}=${pair.value}`)
        .join(' ')
        .toLowerCase();
      return (
        item.policy.name.toLowerCase().includes(term) ||
        item.policy.policy_id.toLowerCase().includes(term) ||
        item.policy.desired_revision_id.toLowerCase().includes(term) ||
        selectorText.includes(term)
      );
    });
  }, [debouncedSearch, items, overriddenOnly]);

  function handleToggleEnabled(policy: FleetPolicyView, nextEnabled: boolean) {
    setToggleError(null);
    setTogglingId(policy.policy_id);
    updateMutation.mutate(
      { policyId: policy.policy_id, payload: { enabled: nextEnabled } },
      {
        onError: (err) => {
          setToggleError(
            isApiError(err) ? err.message : 'Unable to update policy state.'
          );
        },
        onSettled: () => setTogglingId(null),
      }
    );
  }

  return {
    enabledFilter,
    setEnabledFilter,
    overriddenOnly,
    setOverriddenOnly,
    searchValue,
    setSearchValue,
    items,
    allPolicies,
    visibleItems,
    overriddenPolicyCount,
    totalOverriddenWarningCount,
    togglingId,
    toggleError,
    clearToggleError: () => setToggleError(null),
    handleToggleEnabled,
    deleteMutation,
    isLoading: listQuery.isLoading || listQuery.isPlaceholderData,
    isError: listQuery.isError,
    error: listQuery.error,
    isFetching: listQuery.isFetching,
    retry: () => void listQuery.refetch(),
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
