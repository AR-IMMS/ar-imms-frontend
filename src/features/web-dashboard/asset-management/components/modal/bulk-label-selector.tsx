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
    <div className="panel p-4 flex flex-col gap-3 min-h-[28rem] max-h-[65vh]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/40 pb-2.5">
        <div className="flex items-center rounded-md border border-border/60 bg-surface-1/70 p-0.5">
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
                className={`rounded px-2.5 py-1 font-mono text-[10px] tabular-nums transition-colors ${
                  filterTab === tab
                    ? 'bg-cyan/15 text-cyan font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px]">
          {retiredCount > 0 && showNodes && (
            <button
              type="button"
              aria-pressed={showRetired}
              onClick={onToggleShowRetired}
              className={`rounded border px-2 py-1 tabular-nums transition-colors ${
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
            className="text-cyan-ice hover:text-cyan transition-colors"
          >
            Select visible
          </button>
          <span className="text-border">|</span>
          <button
            type="button"
            onClick={onClearSelection}
            disabled={totalSelected === 0}
            className="text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          aria-label="Search export targets"
          value={searchQuery}
          onChange={(e) => onChangeSearch(e.target.value)}
          placeholder="Search racks or nodes..."
          className="w-full rounded-lg border border-[#25304A] bg-background pl-8 pr-3 py-2 font-mono text-xs text-foreground focus:outline-none focus:border-cyan"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2 animate-pulse py-4" aria-busy="true">
          <div className="h-11 rounded bg-white/5 light:bg-black/5" />
          <div className="h-11 rounded bg-white/5 light:bg-black/5" />
          <div className="h-11 rounded bg-white/5 light:bg-black/5" />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-4">
          {showRacks && (
            <section aria-label="Export Racks">
              <div className="label-mono text-[10px] text-cyan-ice mb-1.5 flex items-center justify-between">
                <span>RACKS ({racks.length})</span>
                <span className="text-muted-foreground tabular-nums">
                  {selectedRackIds.size} selected
                </span>
              </div>
              {racks.length === 0 ? (
                <p className="py-3 text-xs font-mono text-muted-foreground">
                  No matching racks found.
                </p>
              ) : (
                <div className="divide-y divide-border/30">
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
              <div className="label-mono text-[10px] text-emerald-400 mb-1.5 flex items-center justify-between">
                <span>NODES ({nodes.length})</span>
                <span className="text-muted-foreground tabular-nums">
                  {selectedAssetIds.size} selected
                </span>
              </div>
              {nodes.length === 0 ? (
                <p className="py-3 text-xs font-mono text-muted-foreground">
                  No matching nodes found.
                </p>
              ) : (
                <div className="divide-y divide-border/30">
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
                    <div className="pt-2 flex justify-center">
                      <button
                        type="button"
                        disabled={isFetchingMoreNodes}
                        onClick={onLoadMoreNodes}
                        className="px-3 py-1 rounded border border-border/70 hover:border-cyan/60 text-[11px] font-mono text-muted-foreground hover:text-cyan-ice transition-colors disabled:opacity-50"
                      >
                        {isFetchingMoreNodes
                          ? 'Loading more nodes...'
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
