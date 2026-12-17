'use client';

import {
  ChevronRight,
  Copy,
  FileCode2,
  Layers,
  Loader2,
  Rocket,
} from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import type { FleetRevisionSummary } from '@/types/fleet-config';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { formatComponentRef } from '../../lib/fleet-utils';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetRevisionSourceBadge } from '../shared/fleet-status-badge';

const MAX_VISIBLE_COMPONENTS = 2;
const ACTION_BUTTON =
  'inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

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
          <table className="w-full min-w-[1080px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="px-4 py-2.5">
                  Revision ID
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Description
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Source
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Components
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Created By
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Created At
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Status
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {revisions.map((revision) => {
                const isSelected = selectedRevisionId === revision.revision_id;
                const isCloning = cloningId === revision.revision_id;
                const visible = revision.required_components.slice(
                  0,
                  MAX_VISIBLE_COMPONENTS
                );
                const hidden =
                  revision.required_components.length - visible.length;
                const envCount = revision.referenced_env_vars?.length ?? 0;

                return (
                  <tr
                    key={revision.revision_id}
                    onClick={() => onSelect(revision.revision_id)}
                    className={`group cursor-pointer transition-colors ${
                      isSelected ? 'bg-primary/5' : 'hover:bg-surface-2'
                    }`}
                  >
                    <td className="px-4 py-2.5 align-top">
                      <div className="mt-0.5 font-mono tabular-nums text-muted-foreground">
                        SHA {revision.sha256.slice(0, 12)}
                      </div>
                      <CopyableUserId value={revision.revision_id} size="xs" />
                    </td>

                    <td className="px-3 py-2.5 align-middle">
                      {revision.description ? (
                        <span
                          title={revision.description}
                          className="block max-w-45 truncate text-foreground"
                        >
                          {revision.description}
                        </span>
                      ) : (
                        <span className="font-mono text-muted-foreground">
                          —
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                      <FleetRevisionSourceBadge source={revision.source} />
                    </td>

                    <td className="px-3 py-2.5 align-middle">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {visible.map((item) => {
                          const label = formatComponentRef(item);
                          return (
                            <span
                              key={label}
                              className="rounded border border-border bg-background px-1.5 py-0.5 text-muted-foreground"
                            >
                              {label}
                            </span>
                          );
                        })}
                        {hidden > 0 ? (
                          <span className="font-mono text-muted-foreground">
                            +{hidden}
                          </span>
                        ) : null}
                        {envCount > 0 ? (
                          <span
                            title={revision.referenced_env_vars?.join(', ')}
                            className="rounded border border-amber/35 bg-amber/10 px-1.5 py-0.5 font-mono text-xs text-amber"
                          >
                            {envCount} env
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-3 py-2.5 align-top">
                      <FleetActorIdentity
                        actorId={revision.created_by}
                        layout="stacked"
                      />
                    </td>

                    <td className="px-3 py-2.5 align-middle whitespace-nowrap font-mono tabular-nums text-foreground">
                      {formatFleetTimestamp(revision.created_at)}
                    </td>

                    <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                      <span className="inline-flex items-center rounded border border-neon-green/35 bg-neon-green/10 px-2 py-0.5 font-mono text-xs font-medium text-neon-green">
                        {revision.status}
                      </span>
                    </td>

                    <td
                      className="px-4 py-2.5 align-middle"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        {canWriteConfig ? (
                          <>
                            <button
                              type="button"
                              title="Clone to Visual Composer"
                              aria-label="Clone to Visual Composer"
                              disabled={isCloning}
                              onClick={() => onCloneToComposer(revision)}
                              className={`${ACTION_BUTTON} disabled:opacity-50`}
                            >
                              {isCloning ? (
                                <Loader2
                                  className="size-4 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Layers className="size-4" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              title="Clone to Raw YAML"
                              aria-label="Clone to Raw YAML"
                              disabled={isCloning}
                              onClick={() => onClone(revision)}
                              className={`${ACTION_BUTTON} disabled:opacity-50`}
                            >
                              <Copy className="size-4" aria-hidden="true" />
                            </button>
                          </>
                        ) : null}
                        {canDeploy ? (
                          <button
                            type="button"
                            title="Deploy to multiple agents"
                            aria-label="Deploy to multiple agents"
                            onClick={() => onDeploy(revision)}
                            className={ACTION_BUTTON}
                          >
                            <Rocket className="size-4" aria-hidden="true" />
                          </button>
                        ) : null}
                        <ChevronRight
                          aria-hidden="true"
                          className={`size-4 ${
                            isSelected
                              ? 'text-primary'
                              : 'text-muted-foreground group-hover:text-primary'
                          }`}
                        />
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
