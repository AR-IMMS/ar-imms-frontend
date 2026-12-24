'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  useFleetConfigurationListQuery,
  useFleetConfigurationQuery,
} from '@/hooks/fleet/use-fleet-config-queries';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { fleetConfigService } from '@/services/fleet-config/fleet-config-service';
import type {
  FleetConfigurationDetail,
  FleetConfigurationPlatform,
  FleetConfigurationSummary,
  FleetRevisionSource,
} from '@/types/fleet-config';
import { useCursorPagination } from '../../../hooks/useCursorPagination';
import { useFleetStore } from '../../../hooks/useFleetStore';
import { parseRawYamlToComposerGraph } from '../../../lib/fleet-composer-yaml-import';
import { injectYamlHeaderComment } from '../../../lib/fleet-yaml-metadata';
import { FLEET_REVISIONS_PAGE_LIMIT } from '../../../lib/fleet-constants';
import { FLEET_SEARCH_DEBOUNCE_MS } from '../../../lib/fleet-ui-constants';
import { isFleetUuid } from '../../shared/fleet-actor-identity';

const EMPTY_CONFIGURATIONS: FleetConfigurationSummary[] = [];

function toConfigurationSummary(
  detail: FleetConfigurationDetail
): FleetConfigurationSummary {
  return {
    config_id: detail.config_id,
    name: detail.name,
    description: detail.description,
    platform: detail.platform,
    latest_version: detail.latest_version,
    latest_revision_id: detail.latest_revision.revision_id,
    latest_revision_sha256: detail.latest_revision.sha256,
    latest_source: detail.latest_revision.source,
    latest_required_components: detail.latest_revision.required_components,
    created_by: detail.created_by,
    created_at: detail.created_at,
    updated_at: detail.updated_at,
  };
}

export function useRevisionLibrary(canReadFleet: boolean) {
  const [platform, setPlatform] = useState<FleetConfigurationPlatform | 'ALL'>(
    'ALL'
  );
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
      ...(platform !== 'ALL' ? { platform } : {}),
      ...(source !== 'ALL' ? { source } : {}),
      ...(debouncedSearch && !isExactUuidLookup
        ? { search: debouncedSearch }
        : {}),
      ...(cursor ? { cursor } : {}),
    }),
    [cursor, debouncedSearch, isExactUuidLookup, platform, source]
  );

  const configurationsQuery = useFleetConfigurationListQuery(
    params,
    canReadFleet && !isExactUuidLookup
  );
  const exactConfigQuery = useFleetConfigurationQuery(
    debouncedSearch,
    canReadFleet && isExactUuidLookup
  );

  const configurations = configurationsQuery.data?.data ?? EMPTY_CONFIGURATIONS;
  const nextCursor = configurationsQuery.data?.pagination.next_cursor;

  const visibleConfigurations = useMemo(() => {
    if (isExactUuidLookup) {
      const exact = exactConfigQuery.data?.data;
      if (!exact) {
        return EMPTY_CONFIGURATIONS;
      }
      if (platform !== 'ALL' && exact.platform !== platform) {
        return EMPTY_CONFIGURATIONS;
      }
      if (source !== 'ALL' && exact.latest_revision.source !== source) {
        return EMPTY_CONFIGURATIONS;
      }
      return [toConfigurationSummary(exact)];
    }
    return configurations;
  }, [
    configurations,
    exactConfigQuery.data?.data,
    isExactUuidLookup,
    platform,
    source,
  ]);

  const isNotFoundExact =
    isExactUuidLookup &&
    exactConfigQuery.isError &&
    isApiError(exactConfigQuery.error) &&
    exactConfigQuery.error.status === 404;

  async function fetchFullRevision(revisionId: string) {
    return queryClient.fetchQuery({
      queryKey: queryKeys.fleetConfig.revisions.detail(revisionId),
      queryFn: () => fleetConfigService.getRevision(revisionId),
    });
  }

  async function handleCloneRaw(config: FleetConfigurationSummary) {
    setCloneError(null);
    setCloningId(config.config_id);
    try {
      const detail = await fetchFullRevision(config.latest_revision_id);
      openRawYamlModal({
        initialYaml: injectYamlHeaderComment(detail.data.raw_yaml, {
          mode: 'clone',
          revisionId: detail.data.revision_id,
          sha256: detail.data.sha256,
          source: detail.data.source,
        }),
        ...(config.description
          ? { initialDescription: config.description }
          : {}),
        sourceNote: `Cloned from ${config.name} (v${config.latest_version}). Saving creates a new immutable revision.`,
      });
    } catch (error) {
      setCloneError(
        isApiError(error)
          ? error.message
          : 'Unable to load full configuration YAML for cloning.'
      );
    } finally {
      setCloningId(null);
    }
  }

  async function handleCloneToComposer(config: FleetConfigurationSummary) {
    setCloneError(null);
    setCloningId(config.config_id);
    try {
      const detail = await fetchFullRevision(config.latest_revision_id);
      const parsed = parseRawYamlToComposerGraph(detail.data.raw_yaml);
      if (!parsed.ok) {
        setCloneError(parsed.error);
        return;
      }
      openComposerModal({
        initialGraph: parsed.data.graph,
        initialPreservedBlocks: parsed.data.preservedRawBlocks,
        ...(config.description
          ? { initialDescription: config.description }
          : {}),
        sourceNote: `Cloned from ${config.name} (v${config.latest_version}). Validate (Dry Run) before saving a new immutable revision.`,
        omittedWarnings: parsed.data.omittedWarnings,
      });
    } catch (error) {
      setCloneError(
        isApiError(error)
          ? error.message
          : 'Unable to load configuration YAML for Visual Composer.'
      );
    } finally {
      setCloningId(null);
    }
  }

  return {
    platform,
    setPlatform,
    source,
    setSource,
    searchValue,
    setSearchValue,
    clearSearch: () => {
      setSearchValue('');
      setDebouncedSearch('');
    },
    isExactUuidLookup,
    visibleConfigurations,
    cloningId,
    cloneError,
    handleCloneRaw,
    handleCloneToComposer,
    tableLoading: isExactUuidLookup
      ? exactConfigQuery.isLoading
      : configurationsQuery.isLoading || configurationsQuery.isPlaceholderData,
    tableError: isExactUuidLookup
      ? exactConfigQuery.isError && !isNotFoundExact
      : configurationsQuery.isError,
    tableErrorObj: isExactUuidLookup
      ? exactConfigQuery.error
      : configurationsQuery.error,
    tableFetching: isExactUuidLookup
      ? exactConfigQuery.isFetching
      : configurationsQuery.isFetching,
    retry: () =>
      void (isExactUuidLookup
        ? exactConfigQuery.refetch()
        : configurationsQuery.refetch()),
    pagination: {
      pageIndex,
      hasPrevious,
      nextCursor,
      goToNext,
      goToPrevious,
      reset,
      isFetching: configurationsQuery.isFetching,
      isError: configurationsQuery.isError,
    },
  };
}
