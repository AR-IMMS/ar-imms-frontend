'use client';

import { ArrowLeftRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useFleetConfigurationRevisionsQuery,
  useFleetRevisionQuery,
} from '@/hooks/fleet/use-fleet-config-queries';
import type { FleetConfigurationRevisionSummary } from '@/types/fleet-config';
import { FleetTableSkeleton } from '../shared/fleet-state-views';
import { FleetYamlDiffViewer } from '../shared/fleet-yaml-diff-viewer';

interface ConfigVersionCompareModalProps {
  configId: string;
  configName: string;
  initialBaseId?: string;
  initialTargetId?: string;
  onClose: () => void;
}

function formatVersionOption(rev: FleetConfigurationRevisionSummary): string {
  const note = rev.change_note?.trim()
    ? ` · ${rev.change_note.trim()}`
    : ` · ${rev.source}`;
  return `v${rev.version} · ${rev.sha256.slice(0, 7)}${note}`;
}

export function ConfigVersionCompareModal({
  configId,
  configName,
  initialBaseId = '',
  initialTargetId = '',
  onClose,
}: ConfigVersionCompareModalProps) {
  const revisionsQuery = useFleetConfigurationRevisionsQuery(configId, {
    limit: 50,
  });
  const versions = useMemo(
    () => revisionsQuery.data?.data ?? [],
    [revisionsQuery.data?.data]
  );

  const [baseId, setBaseId] = useState(initialBaseId);
  const [targetId, setTargetId] = useState(initialTargetId);

  const resolvedTargetId = targetId || versions[0]?.revision_id || '';
  const resolvedBaseId =
    baseId || versions[1]?.revision_id || versions[0]?.revision_id || '';

  const baseQuery = useFleetRevisionQuery(
    resolvedBaseId,
    Boolean(resolvedBaseId)
  );
  const targetQuery = useFleetRevisionQuery(
    resolvedTargetId,
    Boolean(resolvedTargetId)
  );

  const baseMeta = versions.find((v) => v.revision_id === resolvedBaseId);
  const targetMeta = versions.find((v) => v.revision_id === resolvedTargetId);
  const isSame = Boolean(resolvedBaseId) && resolvedBaseId === resolvedTargetId;

  function handleSwap() {
    setBaseId(resolvedTargetId);
    setTargetId(resolvedBaseId);
  }

  return (
    <ModalLayout
      title={`Compare Versions — ${configName}`}
      maxWidth="max-w-5xl"
      onClose={onClose}
    >
      <div className="custom-scrollbar space-y-4 overflow-y-auto p-6 text-xs">
        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <label className="space-y-1.5">
            <span className="block font-semibold text-muted-foreground">
              Base Version (Old)
            </span>
            <select
              aria-label="Base version"
              value={resolvedBaseId}
              onChange={(event) => setBaseId(event.target.value)}
              className="h-9 w-full cursor-pointer rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {versions.map((rev) => (
                <option key={rev.revision_id} value={rev.revision_id}>
                  {formatVersionOption(rev)}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleSwap}
            title="Swap base and target versions"
            aria-label="Swap base and target versions"
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeftRight className="size-3.5" aria-hidden="true" />
            <span className="md:sr-only">Swap</span>
          </button>

          <label className="space-y-1.5">
            <span className="block font-semibold text-muted-foreground">
              Target Version (New)
            </span>
            <select
              aria-label="Target version"
              value={resolvedTargetId}
              onChange={(event) => setTargetId(event.target.value)}
              className="h-9 w-full cursor-pointer rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {versions.map((rev) => (
                <option key={rev.revision_id} value={rev.revision_id}>
                  {formatVersionOption(rev)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {revisionsQuery.isLoading ? (
          <FleetTableSkeleton rows={4} />
        ) : versions.length < 2 ? (
          <div className="rounded-lg border border-dashed border-border bg-background p-6 text-center text-muted-foreground">
            This configuration only has one version so far. Create another
            version to compare changes.
          </div>
        ) : isSame ? (
          <div className="rounded-lg border border-border bg-background p-6 text-center text-muted-foreground">
            Base and Target point to the same version. Choose two distinct
            versions to inspect changes.
          </div>
        ) : baseQuery.isLoading || targetQuery.isLoading ? (
          <FleetTableSkeleton rows={4} />
        ) : (
          <FleetYamlDiffViewer
            previousYaml={baseQuery.data?.data.raw_yaml ?? ''}
            currentYaml={targetQuery.data?.data.raw_yaml ?? ''}
            previousRevisionId={resolvedBaseId}
            currentRevisionId={resolvedTargetId}
            previousLabel={
              baseMeta
                ? `v${baseMeta.version} (${baseMeta.sha256.slice(0, 7)})`
                : `Base ${resolvedBaseId.slice(0, 8)}`
            }
            currentLabel={
              targetMeta
                ? `v${targetMeta.version} (${targetMeta.sha256.slice(0, 7)})`
                : `Target ${resolvedTargetId.slice(0, 8)}`
            }
          />
        )}
      </div>
    </ModalLayout>
  );
}
