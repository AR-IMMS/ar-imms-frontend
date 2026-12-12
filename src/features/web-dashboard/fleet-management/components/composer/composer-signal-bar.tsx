'use client';

import { Plus, X } from 'lucide-react';
import type {
  FleetComposerGraph,
  FleetComposerSignal,
} from '@/types/fleet-config';
import {
  FLEET_COMPOSER_SIGNALS,
  FLEET_SIGNAL_LABEL,
} from '../../lib/fleet-composer-constants';

interface ComposerSignalBarProps {
  graph: FleetComposerGraph;
  activeSignal: FleetComposerSignal | null;
  onSelect: (_signal: FleetComposerSignal) => void;
  onAdd: (_signal: FleetComposerSignal) => void;
  onRemove: (_signal: FleetComposerSignal) => void;
}

export function ComposerSignalBar({
  graph,
  activeSignal,
  onSelect,
  onAdd,
  onRemove,
}: ComposerSignalBarProps) {
  const present = graph.pipelines.map((pipeline) => pipeline.signal);
  const missing = FLEET_COMPOSER_SIGNALS.filter(
    (signal) => !present.includes(signal)
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="tablist" aria-label="Pipelines" className="flex gap-1">
        {present.map((signal) => (
          <div
            key={signal}
            className={`inline-flex h-8 items-center rounded-md border ${
              activeSignal === signal
                ? 'border-primary/40 bg-primary/10'
                : 'border-border bg-surface-1'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSignal === signal}
              onClick={() => onSelect(signal)}
              className={`h-full cursor-pointer rounded-l-md px-3 font-mono text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeSignal === signal
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {FLEET_SIGNAL_LABEL[signal]}
            </button>
            <button
              type="button"
              aria-label={`Remove ${FLEET_SIGNAL_LABEL[signal]} pipeline`}
              onClick={() => onRemove(signal)}
              className="inline-flex h-full w-7 cursor-pointer items-center justify-center rounded-r-md text-muted-foreground hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      {missing.map((signal) => (
        <button
          key={signal}
          type="button"
          onClick={() => onAdd(signal)}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-dashed border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>{FLEET_SIGNAL_LABEL[signal]}</span>
        </button>
      ))}
    </div>
  );
}
