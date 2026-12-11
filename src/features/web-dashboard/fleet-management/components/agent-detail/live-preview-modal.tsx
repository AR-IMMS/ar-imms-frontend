'use client';

import { useRef, useState } from 'react';
import { AlertTriangle, Camera, Play } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useCaptureFleetSnapshotMutation,
  usePreviewFleetProcessorMutation,
} from '@/hooks/fleet/use-fleet-ops-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import {
  FLEET_PREVIEW_MAX_ITEMS,
  FLEET_SNAPSHOT_DEFAULT_ITEMS,
  FLEET_SNAPSHOT_DEFAULT_TIMEOUT_MS,
  FLEET_SNAPSHOT_MAX_ITEMS,
  FLEET_SNAPSHOT_MAX_TIMEOUT_MS,
} from '../../lib/fleet-constants';
import {
  FLEET_DEFAULT_PREVIEW_PIPELINE,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';

export function LivePreviewModal({
  agentId,
  onClose,
}: {
  agentId: string;
  onClose: () => void;
}) {
  const [pipeline, setPipeline] = useState(FLEET_DEFAULT_PREVIEW_PIPELINE);
  const [maxItems, setMaxItems] = useState(FLEET_SNAPSHOT_DEFAULT_ITEMS);
  const [timeoutMs, setTimeoutMs] = useState(FLEET_SNAPSHOT_DEFAULT_TIMEOUT_MS);
  const [processorYaml, setProcessorYaml] = useState(
    'processors:\n  attributes:\n    actions:\n      - key: env\n        value: preview\n        action: upsert'
  );

  const beforePaneRef = useRef<HTMLPreElement>(null);
  const afterPaneRef = useRef<HTMLPreElement>(null);

  const snapshotMutation = useCaptureFleetSnapshotMutation();
  const previewMutation = usePreviewFleetProcessorMutation();

  const snapshot = snapshotMutation.data?.data;
  const snapshotItems = snapshot?.items ?? [];
  const preview = previewMutation.data?.data;
  const isBusy = snapshotMutation.isPending || previewMutation.isPending;

  function handleCaptureSnapshot(event: React.FormEvent) {
    event.preventDefault();
    if (!pipeline.trim()) {
      return;
    }
    previewMutation.reset();
    snapshotMutation.mutate({
      agentId,
      payload: {
        pipeline: pipeline.trim(),
        max_items: Math.min(Math.max(maxItems, 1), FLEET_SNAPSHOT_MAX_ITEMS),
        timeout_ms: Math.min(
          Math.max(timeoutMs, 500),
          FLEET_SNAPSHOT_MAX_TIMEOUT_MS
        ),
      },
    });
  }

  function handleRunPreview() {
    if (!snapshot || !processorYaml.trim()) {
      return;
    }
    previewMutation.mutate({
      ...(snapshot.signal ? { signal: snapshot.signal } : {}),
      snapshot_items: snapshotItems.slice(0, FLEET_PREVIEW_MAX_ITEMS),
      draft_processor_yaml: processorYaml,
    });
  }

  function syncScroll(source: 'before' | 'after') {
    const src =
      source === 'before' ? beforePaneRef.current : afterPaneRef.current;
    const dst =
      source === 'before' ? afterPaneRef.current : beforePaneRef.current;
    if (src && dst && dst.scrollTop !== src.scrollTop) {
      dst.scrollTop = src.scrollTop;
    }
  }

  const errorText = snapshotMutation.isError
    ? isApiError(snapshotMutation.error)
      ? snapshotMutation.error.message
      : 'Failed to capture telemetry snapshot.'
    : previewMutation.isError
      ? isApiError(previewMutation.error)
        ? previewMutation.error.message
        : 'Failed to run isolated processor preview.'
      : null;

  return (
    <ModalLayout
      title="Live Snapshot & Processor Preview"
      maxWidth="max-w-5xl"
      isPending={isBusy}
      onClose={onClose}
    >
      <div className="custom-scrollbar space-y-4 overflow-y-auto p-6">
        <div className="flex items-start gap-2.5 rounded-lg border border-amber/40 bg-amber/10 p-3 text-xs text-amber">
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            Isolated preview only — snapshots capture up to{' '}
            {FLEET_SNAPSHOT_MAX_ITEMS} items (preview evaluates up to{' '}
            {FLEET_PREVIEW_MAX_ITEMS}) and are never dispatched to production
            exporters.
          </p>
        </div>

        <form
          onSubmit={handleCaptureSnapshot}
          className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-background p-3.5"
        >
          <div className="min-w-44 flex-1 space-y-1">
            <label
              htmlFor="snapshot-pipeline"
              className="block text-xs font-medium text-muted-foreground"
            >
              Pipeline
            </label>
            <input
              id="snapshot-pipeline"
              type="text"
              value={pipeline}
              onChange={(event) => setPipeline(event.target.value)}
              placeholder="e.g. metrics"
              className="h-9 w-full rounded-md border border-input bg-surface-1 px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="w-28 space-y-1">
            <label
              htmlFor="snapshot-max-items"
              className="block text-xs font-medium text-muted-foreground"
            >
              Max Items
            </label>
            <input
              id="snapshot-max-items"
              type="number"
              min={1}
              max={FLEET_SNAPSHOT_MAX_ITEMS}
              value={maxItems}
              onChange={(event) => setMaxItems(Number(event.target.value))}
              className="h-9 w-full rounded-md border border-input bg-surface-1 px-3 font-mono text-xs tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="w-32 space-y-1">
            <label
              htmlFor="snapshot-timeout"
              className="block text-xs font-medium text-muted-foreground"
            >
              Timeout (ms)
            </label>
            <input
              id="snapshot-timeout"
              type="number"
              min={500}
              max={FLEET_SNAPSHOT_MAX_TIMEOUT_MS}
              step={500}
              value={timeoutMs}
              onChange={(event) => setTimeoutMs(Number(event.target.value))}
              className="h-9 w-full rounded-md border border-input bg-surface-1 px-3 font-mono text-xs tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <button
            type="submit"
            disabled={isBusy || !pipeline.trim()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <Camera className="size-3.5 text-primary" aria-hidden="true" />
            <span>
              {snapshotMutation.isPending ? 'Capturing…' : 'Capture Snapshot'}
            </span>
          </button>
        </form>

        {snapshot ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-2/60 px-3 py-2 text-xs">
            <span className="font-mono tabular-nums text-foreground">
              Captured {snapshotItems.length}{' '}
              {snapshotItems.length === 1 ? 'item' : 'items'} ·{' '}
              {formatFleetTimestamp(snapshot.captured_at)}
            </span>
            {snapshot.truncated ? (
              <span className="rounded border border-amber/40 bg-amber/10 px-2 py-0.5 font-mono text-xs text-amber">
                Truncated to bounded limit
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="draft-processor-yaml"
              className="text-xs font-semibold text-foreground"
            >
              Draft Processor YAML
            </label>
            <button
              type="button"
              onClick={handleRunPreview}
              disabled={isBusy || !snapshot || !processorYaml.trim()}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play className="size-3.5" aria-hidden="true" />
              <span>
                {previewMutation.isPending ? 'Running…' : 'Run Preview'}
              </span>
            </button>
          </div>
          <textarea
            id="draft-processor-yaml"
            rows={5}
            value={processorYaml}
            onChange={(event) => setProcessorYaml(event.target.value)}
            className="custom-scrollbar w-full rounded-md border border-input bg-background p-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {errorText ? (
          <p
            role="alert"
            className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
          >
            {errorText}
          </p>
        ) : null}

        {preview?.warnings?.length ? (
          <div className="space-y-1 rounded-md border border-amber/40 bg-amber/10 p-3 text-xs text-amber">
            {preview.warnings.map((warning, idx) => (
              <div key={idx}>{warning}</div>
            ))}
          </div>
        ) : null}

        {preview ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="overflow-hidden rounded-lg border border-border bg-background">
              <div className="border-b border-border bg-surface-2/80 px-3 py-2 font-mono text-xs font-semibold text-foreground">
                BEFORE ({(preview.before ?? snapshotItems).length} items)
              </div>
              <pre
                ref={beforePaneRef}
                onScroll={() => syncScroll('before')}
                className="custom-scrollbar h-60 overflow-auto p-3 font-mono text-xs text-muted-foreground"
              >
                {JSON.stringify(preview.before ?? snapshotItems, null, 2)}
              </pre>
            </div>

            <div className="overflow-hidden rounded-lg border border-border bg-background">
              <div className="border-b border-border bg-surface-2/80 px-3 py-2 font-mono text-xs font-semibold text-neon-green">
                AFTER ({(preview.after ?? []).length} items)
              </div>
              <pre
                ref={afterPaneRef}
                onScroll={() => syncScroll('after')}
                className="custom-scrollbar h-60 overflow-auto p-3 font-mono text-xs text-foreground"
              >
                {JSON.stringify(preview.after ?? [], null, 2)}
              </pre>
            </div>
          </div>
        ) : null}
      </div>
    </ModalLayout>
  );
}
