'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Check,
  Copy,
  Eye,
  FileCode2,
  Hash,
  Layers,
  Loader2,
  MoreVertical,
  Rocket,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  FleetComponentRef,
  FleetRevisionSummary,
} from '@/types/fleet-config';
import {
  FLEET_COMPONENT_KIND_ORDER,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { formatComponentRef } from '../../lib/fleet-utils';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetRevisionSourceBadge } from '../shared/fleet-status-badge';

const MAX_VISIBLE_COMPONENTS = 2;
const ROW_ACTION_BUTTON =
  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2/60 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';
const MENU_ITEM_CLASS =
  'flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-xs text-foreground outline-none transition-colors data-[highlighted]:bg-surface-2 data-[highlighted]:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50';

function sortComponentsForDisplay(
  items: FleetComponentRef[]
): FleetComponentRef[] {
  return [...items].sort((a, b) => {
    const idxA = FLEET_COMPONENT_KIND_ORDER.indexOf(a.kind);
    const idxB = FLEET_COMPONENT_KIND_ORDER.indexOf(b.kind);
    return (
      (idxA === -1 ? Number.MAX_SAFE_INTEGER : idxA) -
      (idxB === -1 ? Number.MAX_SAFE_INTEGER : idxB)
    );
  });
}

function CopyHashCell({ sha256 }: { sha256: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), 1200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function handleCopy(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(sha256);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      <span
        translate="no"
        title={sha256}
        className="font-mono text-xs tabular-nums text-foreground/90"
      >
        {sha256.slice(0, 7)}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copy SHA-256 ${sha256.slice(0, 7)}`}
        title={copied ? 'Copied' : 'Copy full SHA-256'}
        className="inline-flex size-6 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {copied ? (
          <Check className="size-3.5 text-neon-green" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

interface RevisionLibraryTableProps {
  revisions: FleetRevisionSummary[];
  selectedRevisionId: string | null;
  cloningId: string | null;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  canWriteConfig: boolean;
  canDeploy: boolean;
  onRetry: () => void;
  onSelect: (_revisionId: string) => void;
  onClone: (_revision: FleetRevisionSummary) => void;
  onCloneToComposer: (_revision: FleetRevisionSummary) => void;
  onDeploy: (_revision: FleetRevisionSummary) => void;
  onCreate: () => void;
}

export function RevisionLibraryTable({
  revisions,
  selectedRevisionId,
  cloningId,
  isLoading,
  isError,
  error,
  isFetching,
  canWriteConfig,
  canDeploy,
  onRetry,
  onSelect,
  onClone,
  onCloneToComposer,
  onDeploy,
  onCreate,
}: RevisionLibraryTableProps) {
  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Ignore clipboard write errors in restricted browser contexts.
    }
  }

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-1">
      {isError ? (
        <FleetErrorState
          error={error}
          fallbackMessage="Unable to load configuration revisions."
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <FleetTableSkeleton rows={5} />
      ) : revisions.length === 0 ? (
        <FleetEmptyState
          icon={FileCode2}
          title="No configuration revisions match"
          description="Create an immutable revision from Raw YAML or the Visual Composer, or clear active filters."
          action={
            canWriteConfig ? (
              <button
                type="button"
                onClick={onCreate}
                className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                New from YAML
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="custom-scrollbar flex-1 min-h-0 overflow-auto">
          <table className="w-full min-w-[960px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th
                  scope="col"
                  className="min-w-[260px] max-w-[340px] px-4 py-3"
                >
                  Name
                </th>
                <th scope="col" className="px-3 py-3 whitespace-nowrap">
                  Hash
                </th>
                <th scope="col" className="px-3 py-3 whitespace-nowrap">
                  Source
                </th>
                <th scope="col" className="px-3 py-3 whitespace-nowrap">
                  Components
                </th>
                <th scope="col" className="px-3 py-3 whitespace-nowrap">
                  Created At
                </th>
                <th scope="col" className="px-3 py-3 whitespace-nowrap">
                  Created By
                </th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 text-xs">
              {revisions.map((revision) => {
                const isSelected = selectedRevisionId === revision.revision_id;
                const isCloning = cloningId === revision.revision_id;
                const displayName =
                  revision.name?.trim() || `rev-${revision.sha256.slice(0, 7)}`;
                const description = revision.description?.trim() || null;
                const orderedComponents = sortComponentsForDisplay(
                  revision.required_components
                );
                const visible = orderedComponents.slice(
                  0,
                  MAX_VISIBLE_COMPONENTS
                );
                const hiddenItems = orderedComponents.slice(
                  MAX_VISIBLE_COMPONENTS
                );
                const hiddenCount = hiddenItems.length;

                return (
                  <tr
                    key={revision.revision_id}
                    onClick={() => onSelect(revision.revision_id)}
                    className={`group cursor-pointer transition-colors ${
                      isSelected ? 'bg-primary/5' : 'hover:bg-surface-2/60'
                    }`}
                  >
                    <td className="min-w-[260px] max-w-[340px] px-4 py-3.5 align-middle">
                      <div
                        title={displayName}
                        className="truncate font-mono text-[13px] font-semibold leading-snug tracking-tight text-foreground"
                      >
                        {displayName}
                      </div>
                      {description ? (
                        <div
                          title={description}
                          className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground"
                        >
                          {description}
                        </div>
                      ) : null}
                    </td>

                    <td className="px-3 py-3.5 align-middle whitespace-nowrap">
                      <CopyHashCell sha256={revision.sha256} />
                    </td>

                    <td className="px-3 py-3.5 align-middle whitespace-nowrap">
                      <FleetRevisionSourceBadge source={revision.source} />
                    </td>

                    <td className="px-3 py-3.5 align-middle">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {visible.map((item) => {
                          const refLabel = formatComponentRef(item);
                          return (
                            <span
                              key={refLabel}
                              title={refLabel}
                              className="rounded-md border border-border bg-surface-2/70 px-2 py-0.5 font-mono text-xs text-muted-foreground whitespace-nowrap"
                            >
                              {item.type}
                            </span>
                          );
                        })}
                        {hiddenCount > 0 ? (
                          <span
                            title={hiddenItems
                              .map(formatComponentRef)
                              .join(', ')}
                            className="rounded-md border border-border bg-surface-2/70 px-2 py-0.5 font-mono text-xs text-muted-foreground whitespace-nowrap"
                          >
                            +{hiddenCount}
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-3 py-3.5 align-middle whitespace-nowrap font-mono text-xs tabular-nums text-foreground/90">
                      {formatFleetTimestamp(revision.created_at)}
                    </td>

                    <td className="px-3 py-3.5 align-middle whitespace-nowrap">
                      <FleetActorIdentity
                        actorId={revision.created_by}
                        layout="compact"
                      />
                    </td>

                    <td
                      className="px-4 py-3.5 align-middle whitespace-nowrap"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="flex items-center gap-2">
                        {canWriteConfig ? (
                          <button
                            type="button"
                            disabled={isCloning}
                            onClick={() =>
                              revision.source === 'COMPOSER'
                                ? onCloneToComposer(revision)
                                : onClone(revision)
                            }
                            className={ROW_ACTION_BUTTON}
                          >
                            {isCloning ? (
                              <Loader2
                                className="size-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Copy className="size-3.5" aria-hidden="true" />
                            )}
                            <span>Clone</span>
                          </button>
                        ) : null}

                        {canDeploy ? (
                          <button
                            type="button"
                            onClick={() => onDeploy(revision)}
                            className={ROW_ACTION_BUTTON}
                          >
                            <Rocket className="size-3.5" aria-hidden="true" />
                            <span>Deploy</span>
                          </button>
                        ) : null}

                        <DropdownMenu.Root>
                          <DropdownMenu.Trigger asChild>
                            <button
                              type="button"
                              aria-label="More revision actions"
                              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <MoreVertical
                                className="size-4"
                                aria-hidden="true"
                              />
                            </button>
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content
                              align="end"
                              sideOffset={6}
                              className="z-50 min-w-48 rounded-md border border-border bg-popover p-1 shadow-md"
                            >
                              <DropdownMenu.Item
                                className={MENU_ITEM_CLASS}
                                onSelect={() => onSelect(revision.revision_id)}
                              >
                                <Eye
                                  className="size-3.5 text-muted-foreground"
                                  aria-hidden="true"
                                />
                                <span>View details</span>
                              </DropdownMenu.Item>
                              {canWriteConfig ? (
                                <>
                                  <DropdownMenu.Item
                                    disabled={isCloning}
                                    className={MENU_ITEM_CLASS}
                                    onSelect={() => onCloneToComposer(revision)}
                                  >
                                    <Layers
                                      className="size-3.5 text-muted-foreground"
                                      aria-hidden="true"
                                    />
                                    <span>Clone to Visual Composer</span>
                                  </DropdownMenu.Item>
                                  <DropdownMenu.Item
                                    disabled={isCloning}
                                    className={MENU_ITEM_CLASS}
                                    onSelect={() => onClone(revision)}
                                  >
                                    <FileCode2
                                      className="size-3.5 text-muted-foreground"
                                      aria-hidden="true"
                                    />
                                    <span>Clone to Raw YAML</span>
                                  </DropdownMenu.Item>
                                </>
                              ) : null}
                              <DropdownMenu.Separator className="my-1 h-px bg-border" />
                              <DropdownMenu.Item
                                className={MENU_ITEM_CLASS}
                                onSelect={() =>
                                  void copyText(revision.revision_id)
                                }
                              >
                                <Copy
                                  className="size-3.5 text-muted-foreground"
                                  aria-hidden="true"
                                />
                                <span>Copy Revision ID</span>
                              </DropdownMenu.Item>
                              <DropdownMenu.Item
                                className={MENU_ITEM_CLASS}
                                onSelect={() => void copyText(revision.sha256)}
                              >
                                <Hash
                                  className="size-3.5 text-muted-foreground"
                                  aria-hidden="true"
                                />
                                <span>Copy full SHA-256</span>
                              </DropdownMenu.Item>
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu.Root>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
