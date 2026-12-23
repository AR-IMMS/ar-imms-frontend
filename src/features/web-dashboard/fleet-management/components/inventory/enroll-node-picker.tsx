'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AlertCircle, ArrowUpRight, Check, Search } from 'lucide-react';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { AssetApiAsset } from '@/types/assets';
import {
  type EnrollmentEligibilityResult,
  isNodeQuickEligible,
  sortNodesForEnrollment,
} from '../../lib/fleet-enrollment-eligibility';
import { EnrollCaSection } from './enroll-ca-section';

type NodeFilterMode = 'all' | 'eligible';

interface EnrollNodePickerProps {
  nodes: AssetApiAsset[];
  rackNameById: Map<string, string>;
  isLoading: boolean;
  error: unknown;
  selectedNodeId: string | null;
  eligibilityResult: EnrollmentEligibilityResult | null;
  onSelectNode: (_nodeId: string) => void;
  onRetry: () => void;
  onCancel: () => void;
  onContinue: () => void;
}

function formatPlacement(
  node: AssetApiAsset,
  rackNameById: Map<string, string>
): string {
  if (!node.current_placement) {
    return 'Unplaced';
  }
  const rackName =
    rackNameById.get(node.current_placement.rack_id) ??
    node.current_placement.rack_id.slice(0, 8);
  return `${rackName} · U${node.current_placement.u_position}`;
}

export function EnrollNodePicker({
  nodes,
  rackNameById,
  isLoading,
  error,
  selectedNodeId,
  eligibilityResult,
  onSelectNode,
  onRetry,
  onCancel,
  onContinue,
}: EnrollNodePickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<NodeFilterMode>('all');

  const sortedNodes = useMemo(() => sortNodesForEnrollment(nodes), [nodes]);
  const eligibleCount = useMemo(
    () => sortedNodes.filter(isNodeQuickEligible).length,
    [sortedNodes]
  );

  const visibleNodes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sortedNodes.filter((node) => {
      if (filterMode === 'eligible' && !isNodeQuickEligible(node)) {
        return false;
      }
      if (!query) {
        return true;
      }
      const hostname = node.hardware?.hostname?.toLowerCase() ?? '';
      return (
        node.name.toLowerCase().includes(query) ||
        node.id.toLowerCase().includes(query) ||
        hostname.includes(query)
      );
    });
  }, [filterMode, searchQuery, sortedNodes]);

  const errorMessage = error
    ? isApiError(error)
      ? error.status === 403
        ? 'Missing asset:read permission. Ask an administrator for access to list nodes.'
        : error.message
      : 'Unable to load registered nodes.'
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-48 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by node name, hostname, or ID…"
            aria-label="Search nodes"
            className="h-9 w-full rounded-md border border-input bg-background pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div
          role="group"
          aria-label="Filter nodes by eligibility"
          className="inline-flex h-9 shrink-0 rounded-md border border-border bg-surface-2 p-0.5 text-xs"
        >
          {(
            [
              { id: 'all', label: `All (${sortedNodes.length})` },
              { id: 'eligible', label: `Eligible (${eligibleCount})` },
            ] as const
          ).map((option) => {
            const active = filterMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilterMode(option.id)}
                className={`cursor-pointer rounded px-2.5 font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'bg-surface-1 text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-critical/40 bg-critical/10 px-4 py-3 text-xs text-critical"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onRetry}
            className="cursor-pointer rounded border border-critical/40 bg-surface-1 px-2.5 py-1 font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Retry
          </button>
        </div>
      ) : isLoading ? (
        <div className="space-y-2 rounded-lg border border-border bg-background p-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded bg-surface-2" />
          ))}
        </div>
      ) : visibleNodes.length === 0 ? (
        <div className="space-y-2 rounded-lg border border-dashed border-border bg-background px-4 py-8 text-center text-xs text-muted-foreground">
          <p>
            {filterMode === 'eligible'
              ? 'No active, placed, unbound nodes match your search.'
              : 'No registered nodes found.'}
          </p>
          <Link
            href="/assets"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>Open Asset Management</span>
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div
          role="radiogroup"
          aria-label="Select target node"
          className="custom-scrollbar max-h-72 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-background"
        >
          {visibleNodes.map((node) => {
            const selected = selectedNodeId === node.id;
            const eligible = isNodeQuickEligible(node);
            const isPlaced = Boolean(node.current_placement);
            const hasAgent = Boolean(node.agent_id);
            return (
              <button
                key={node.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onSelectNode(node.id)}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                  selected ? 'bg-primary/10' : 'hover:bg-surface-2/70'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      selected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-surface-1'
                    }`}
                    aria-hidden="true"
                  >
                    {selected ? (
                      <Check className="size-2.5" strokeWidth={3} />
                    ) : null}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium text-foreground">
                        {node.name}
                      </span>
                      {node.hardware?.hostname ? (
                        <span className="truncate font-mono text-muted-foreground">
                          {node.hardware.hostname}
                        </span>
                      ) : null}
                    </div>
                    <div className="truncate font-mono tabular-nums text-muted-foreground">
                      {node.id}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 font-mono">
                  <span
                    className={
                      isPlaced ? 'tabular-nums text-foreground' : 'text-amber'
                    }
                  >
                    {formatPlacement(node, rackNameById)}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-medium ${node.lifecycle_state === 'ACTIVE' ? 'border-neon-green/35 bg-neon-green/10 text-neon-green' : node.lifecycle_state === 'MAINTENANCE' ? 'border-amber/35 bg-amber/10 text-amber' : 'border-critical/35 bg-critical/10 text-critical'}`}
                  >
                    {node.lifecycle_state}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-medium ${hasAgent ? 'border-border bg-surface-2 text-muted-foreground' : eligible ? 'border-primary/35 bg-primary/10 text-primary' : 'border-border bg-surface-1 text-muted-foreground'}`}
                  >
                    {hasAgent ? 'Agent bound' : 'Unbound'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {eligibilityResult && !eligibilityResult.eligible ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-critical/40 bg-critical/10 p-3 text-xs text-critical"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div className="space-y-1.5">
            <ul className="list-disc space-y-1 pl-4 leading-relaxed">
              {eligibilityResult.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
            {eligibilityResult.needsAssetManagement ? (
              <Link
                href="/assets"
                className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-2 hover:text-primary"
              >
                <span>Open Asset Management</span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <EnrollCaSection />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedNodeId || isLoading}
            onClick={onContinue}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
