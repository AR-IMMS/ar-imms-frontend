'use client';

import { Search } from 'lucide-react';
import type {
  AssetApiAsset,
  AssetApiQrMapping,
  AssetApiRack,
  AssetQrTargetType,
} from '@/types/assets';
import {
  BULK_LABEL_FILTER_TABS,
  LABEL_EXPORT_MAX_TARGETS,
  type BulkLabelFilterTab,
} from '../../lib/constant';
import { buildQrTargetKey } from '../../lib/utils/qr-label';
import { BulkNodeRow, BulkRackRow } from './bulk-label-rows';

interface BulkLabelSelectorProps {
  racks: AssetApiRack[];
  nodes: AssetApiAsset[];
  retiredCount: number;
  isLoading: boolean;
  hasMoreNodes: boolean;
  isFetchingMoreNodes: boolean;
  onLoadMoreNodes: () => void;
  filterTab: BulkLabelFilterTab;
  searchQuery: string;
  showRetired: boolean;
  selectedRackIds: Set<string>;
  selectedAssetIds: Set<string>;
  qrMappings: Record<string, AssetApiQrMapping>;
  assigningTargetKey: string | null;
  onChangeFilterTab: (_tab: BulkLabelFilterTab) => void;
  onChangeSearch: (_value: string) => void;
  onToggleShowRetired: () => void;
  onToggleRack: (_rackId: string) => void;
  onToggleNode: (_assetId: string) => void;
  onSelectVisible: () => void;
  onClearSelection: () => void;
  onQuickAssignQr: (
    _type: AssetQrTargetType,
    _id: string,
    _name: string
  ) => void;
}

export function BulkLabelSelector({
  racks,
  nodes,
  retiredCount,
  isLoading,
  hasMoreNodes,
  isFetchingMoreNodes,
  onLoadMoreNodes,
  filterTab,
  searchQuery,
  showRetired,
  selectedRackIds,
  selectedAssetIds,
  qrMappings,
  assigningTargetKey,
  onChangeFilterTab,
  onChangeSearch,
  onToggleShowRetired,
  onToggleRack,
  onToggleNode,
  onSelectVisible,
  onClearSelection,
  onQuickAssignQr,
}: BulkLabelSelectorProps) {
  const totalSelected = selectedRackIds.size + selectedAssetIds.size;
  const atLimit = totalSelected >= LABEL_EXPORT_MAX_TARGETS;

  const showRacks = filterTab !== 'nodes';
  const showNodes = filterTab !== 'racks';

  return (
    <div className="flex max-h-[65vh] min-h-112 flex-col gap-3 rounded-lg border border-border bg-surface-1 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex items-center rounded-md border border-border bg-surface-2 p-0.5">
          {BULK_LABEL_FILTER_TABS.map((tab) => {
            const label =
              tab === 'all'
                ? 'All'
                : tab === 'racks'
                  ? `Racks (${racks.length})`
                  : `Nodes (${nodes.length})`;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => onChangeFilterTab(tab)}
                className={`rounded px-2.5 py-1 text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  filterTab === tab
                    ? 'bg-primary/15 font-semibold text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs">
          {retiredCount > 0 && showNodes && (
            <button
              type="button"
              aria-pressed={showRetired}
              onClick={onToggleShowRetired}
              className={`rounded border px-2 py-1 tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                showRetired
                  ? 'border-critical/40 bg-critical/10 text-critical'
                  : 'border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              Show retired ({retiredCount})
            </button>
          )}
          <button
            type="button"
            onClick={onSelectVisible}
            className="rounded px-1 text-primary transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Select visible
          </button>
          <span className="text-border" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            onClick={onClearSelection}
            disabled={totalSelected === 0}
            className="rounded px-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="text"
          aria-label="Search export targets"
          autoComplete="off"
          spellCheck={false}
          value={searchQuery}
          onChange={(e) => onChangeSearch(e.target.value)}
          placeholder="Search racks or nodes…"
          className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-2 py-4" aria-busy="true">
          <div className="h-11 rounded bg-surface-2" />
          <div className="h-11 rounded bg-surface-2" />
          <div className="h-11 rounded bg-surface-2" />
        </div>
      ) : (
        <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto pr-1">
          {showRacks && (
            <section aria-label="Export Racks">
              <div className="mb-1.5 flex items-center justify-between text-xs font-medium uppercase text-entity-rack">
                <span>Racks ({racks.length})</span>
                <span className="tabular-nums text-muted-foreground">
                  {selectedRackIds.size} selected
                </span>
              </div>
              {racks.length === 0 ? (
                <p className="py-3 font-mono text-xs text-muted-foreground">
                  No matching racks found.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {racks.map((rack) => {
                    const key = buildQrTargetKey('rack', rack.id);
                    return (
                      <BulkRackRow
                        key={rack.id}
                        rack={rack}
                        isChecked={selectedRackIds.has(rack.id)}
                        atLimit={atLimit}
                        hasSessionQr={Boolean(qrMappings[key]?.active)}
                        isAssigning={assigningTargetKey === key}
                        onToggle={() => onToggleRack(rack.id)}
                        onAssignQr={() =>
                          onQuickAssignQr('rack', rack.id, rack.name)
                        }
                      />
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {showNodes && (
            <section aria-label="Export Nodes">
              <div className="mb-1.5 flex items-center justify-between text-xs font-medium uppercase text-entity-node">
                <span>Nodes ({nodes.length})</span>
                <span className="tabular-nums text-muted-foreground">
                  {selectedAssetIds.size} selected
                </span>
              </div>
              {nodes.length === 0 ? (
                <p className="py-3 font-mono text-xs text-muted-foreground">
                  No matching nodes found.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {nodes.map((node) => {
                    const key = buildQrTargetKey('asset', node.id);
                    return (
                      <BulkNodeRow
                        key={node.id}
                        node={node}
                        isChecked={selectedAssetIds.has(node.id)}
                        atLimit={atLimit}
                        hasSessionQr={Boolean(qrMappings[key]?.active)}
                        isAssigning={assigningTargetKey === key}
                        onToggle={() => onToggleNode(node.id)}
                        onAssignQr={() =>
                          onQuickAssignQr('asset', node.id, node.name)
                        }
                      />
                    );
                  })}
                  {hasMoreNodes && (
                    <div className="flex justify-center pt-2">
                      <button
                        type="button"
                        disabled={isFetchingMoreNodes}
                        onClick={onLoadMoreNodes}
                        className="rounded border border-border px-3 py-1 font-mono text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                      >
                        {isFetchingMoreNodes
                          ? 'Loading more nodes…'
                          : 'Load more nodes'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
