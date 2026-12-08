'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useAssignAssetQrMutation,
  useAssignRackQrMutation,
  useExportAssetLabelsMutation,
} from '@/hooks/asset/use-asset-mutations';
import {
  useInfiniteAssetListQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { AssetQrTargetType, LabelFormat } from '@/types/assets';
import { BulkLabelSelector } from './components/modal/bulk-label-selector';
import {
  BulkLabelSummary,
  type SelectedExportItem,
} from './components/modal/bulk-label-summary';
import { useAssetStore } from './hooks/useAssetStore';
import {
  ASSET_PAGE_SIZE_MAX,
  LABEL_EXPORT_MAX_TARGETS,
  type BulkLabelFilterTab,
} from './lib/constant';
import {
  buildLabelExportFilename,
  buildQrTargetKey,
  collectVisibleSelection,
  toggleIdWithLimit,
  triggerBlobDownload,
} from './lib/utils/qr-label';

export default function BulkMarkerExport({ onClose }: { onClose: () => void }) {
  const racksQuery = useRackListQuery({}, true);
  const assetsQuery = useInfiniteAssetListQuery({
    page_size: ASSET_PAGE_SIZE_MAX,
  });
  const qrMappings = useAssetStore((s) => s.qrMappings);
  const setQrMapping = useAssetStore((s) => s.setQrMapping);

  const assignRackQr = useAssignRackQrMutation();
  const assignAssetQr = useAssignAssetQrMutation();
  const exportLabels = useExportAssetLabelsMutation();

  const [filterTab, setFilterTab] = useState<BulkLabelFilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showRetired, setShowRetired] = useState(false);
  const [selectedRackIds, setSelectedRackIds] = useState<Set<string>>(
    () => new Set()
  );
  const [selectedAssetIds, setSelectedAssetIds] = useState<Set<string>>(
    () => new Set()
  );
  const [format, setFormat] = useState<LabelFormat>('pdf');
  const [assigningTargetKey, setAssigningTargetKey] = useState<string | null>(
    null
  );
  const [isAssigningBatch, setIsAssigningBatch] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastExportedFormat, setLastExportedFormat] =
    useState<LabelFormat | null>(null);

  const allRacks = useMemo(
    () => racksQuery.data?.data ?? [],
    [racksQuery.data]
  );
  const allNodes = useMemo(
    () => assetsQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [assetsQuery.data]
  );

  const retiredCount = useMemo(
    () =>
      allNodes.filter((n) => n.lifecycle_state === 'RETIRED').length +
      allRacks.filter((r) => r.status === 'RETIRED').length,
    [allNodes, allRacks]
  );

  const query = searchQuery.trim().toLowerCase();

  const visibleRacks = useMemo(
    () =>
      allRacks.filter(
        (r) =>
          (showRetired || r.status !== 'RETIRED') &&
          (!query ||
            r.name.toLowerCase().includes(query) ||
            (r.location_label ?? '').toLowerCase().includes(query))
      ),
    [allRacks, showRetired, query]
  );

  const visibleNodes = useMemo(
    () =>
      allNodes.filter(
        (n) =>
          (showRetired || n.lifecycle_state !== 'RETIRED') &&
          (!query ||
            n.name.toLowerCase().includes(query) ||
            (n.manufacturer_serial_number ?? '').toLowerCase().includes(query))
      ),
    [allNodes, showRetired, query]
  );

  const selectedItems = useMemo<SelectedExportItem[]>(() => {
    const rackItems: SelectedExportItem[] = allRacks
      .filter((r) => selectedRackIds.has(r.id))
      .map((r) => ({
        type: 'rack',
        id: r.id,
        name: r.name,
        hasSessionQr: Boolean(
          qrMappings[buildQrTargetKey('rack', r.id)]?.active
        ),
        isRetired: r.status === 'RETIRED',
      }));

    const nodeItems: SelectedExportItem[] = allNodes
      .filter((n) => selectedAssetIds.has(n.id))
      .map((n) => ({
        type: 'asset',
        id: n.id,
        name: n.name,
        hasSessionQr: Boolean(
          qrMappings[buildQrTargetKey('asset', n.id)]?.active
        ),
        isRetired: n.lifecycle_state === 'RETIRED',
      }));

    return [...rackItems, ...nodeItems];
  }, [allRacks, allNodes, selectedRackIds, selectedAssetIds, qrMappings]);

  const missingQrAssignable = useMemo(
    () => selectedItems.filter((item) => !item.hasSessionQr && !item.isRetired),
    [selectedItems]
  );

  const isBusy = exportLabels.isPending || isAssigningBatch;

  const handleSelectVisible = () => {
    setExportError(null);
    const next = collectVisibleSelection(
      selectedRackIds,
      selectedAssetIds,
      visibleRacks,
      visibleNodes,
      filterTab !== 'nodes',
      filterTab !== 'racks',
      LABEL_EXPORT_MAX_TARGETS
    );
    setSelectedRackIds(next.rackIds);
    setSelectedAssetIds(next.assetIds);
  };

  const handleQuickAssignQr = async (
    type: AssetQrTargetType,
    id: string,
    name: string
  ) => {
    const key = buildQrTargetKey(type, id);
    setAssigningTargetKey(key);
    try {
      const res =
        type === 'rack'
          ? await assignRackQr.mutateAsync(id)
          : await assignAssetQr.mutateAsync(id);
      setQrMapping(res.data);
      setExportError(null);
      toast.success(`QR mapping assigned to "${name}".`);
    } finally {
      setAssigningTargetKey(null);
    }
  };

  const handleAssignMissingBatch = async () => {
    if (missingQrAssignable.length === 0 || isBusy) return;
    setIsAssigningBatch(true);
    setExportError(null);
    let assigned = 0;
    let failed = 0;

    for (const item of missingQrAssignable) {
      try {
        const res =
          item.type === 'rack'
            ? await assignRackQr.mutateAsync(item.id)
            : await assignAssetQr.mutateAsync(item.id);
        setQrMapping(res.data);
        assigned += 1;
      } catch {
        failed += 1;
      }
    }

    setIsAssigningBatch(false);
    if (failed === 0) toast.success(`Assigned QR to ${assigned} target(s).`);
    else toast.warning(`Assigned ${assigned} QR; ${failed} failed.`);
  };

  const handleExport = () => {
    if (isBusy) return;
    setExportError(null);
    exportLabels.mutate(
      {
        format,
        payload: {
          ...(selectedRackIds.size > 0
            ? { rack_ids: Array.from(selectedRackIds) }
            : {}),
          ...(selectedAssetIds.size > 0
            ? { asset_ids: Array.from(selectedAssetIds) }
            : {}),
        },
      },
      {
        onSuccess: (blob) => {
          triggerBlobDownload(blob, buildLabelExportFilename(format));
          setLastExportedFormat(format);
          toast.success(`Exported ${format.toUpperCase()} label document.`);
        },
        onError: (err) => {
          setExportError(
            isApiError(err)
              ? err.message
              : 'Could not export labels. Ensure all targets have an active QR.'
          );
        },
      }
    );
  };

  const toggleTargetId = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string,
    otherCount: number
  ) => {
    setExportError(null);
    setter((prev) =>
      toggleIdWithLimit(prev, id, otherCount, LABEL_EXPORT_MAX_TARGETS)
    );
  };

  return (
    <ModalLayout
      onClose={isBusy ? () => undefined : onClose}
      eyebrow="LABEL GENERATION"
      title="Bulk Label Export"
      isPending={isBusy}
      maxWidth="max-w-5xl"
    >
      <div className="custom-scrollbar grid grid-cols-1 gap-5 overflow-y-auto p-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <BulkLabelSelector
            racks={visibleRacks}
            nodes={visibleNodes}
            retiredCount={retiredCount}
            isLoading={racksQuery.isLoading || assetsQuery.isLoading}
            hasMoreNodes={Boolean(assetsQuery.hasNextPage)}
            isFetchingMoreNodes={assetsQuery.isFetchingNextPage}
            onLoadMoreNodes={() => assetsQuery.fetchNextPage()}
            filterTab={filterTab}
            searchQuery={searchQuery}
            showRetired={showRetired}
            selectedRackIds={selectedRackIds}
            selectedAssetIds={selectedAssetIds}
            qrMappings={qrMappings}
            assigningTargetKey={assigningTargetKey}
            onChangeFilterTab={setFilterTab}
            onChangeSearch={setSearchQuery}
            onToggleShowRetired={() => setShowRetired((prev) => !prev)}
            onToggleRack={(id) =>
              toggleTargetId(setSelectedRackIds, id, selectedAssetIds.size)
            }
            onToggleNode={(id) =>
              toggleTargetId(setSelectedAssetIds, id, selectedRackIds.size)
            }
            onSelectVisible={handleSelectVisible}
            onClearSelection={() => {
              setExportError(null);
              setSelectedRackIds(new Set());
              setSelectedAssetIds(new Set());
            }}
            onQuickAssignQr={handleQuickAssignQr}
          />
        </div>
        <div className="lg:col-span-5">
          <BulkLabelSummary
            format={format}
            selectedRacksCount={selectedRackIds.size}
            selectedNodesCount={selectedAssetIds.size}
            selectedItems={selectedItems}
            missingQrAssignableCount={missingQrAssignable.length}
            isAssigningBatch={isAssigningBatch}
            isExporting={exportLabels.isPending}
            exportError={exportError}
            lastExportedFormat={lastExportedFormat}
            onChangeFormat={(fmt) => {
              setFormat(fmt);
              setExportError(null);
            }}
            onAssignMissingBatch={handleAssignMissingBatch}
            onExport={handleExport}
          />
        </div>
      </div>
    </ModalLayout>
  );
}
