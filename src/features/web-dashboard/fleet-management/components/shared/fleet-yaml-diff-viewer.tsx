'use client';

import { useMemo, useState } from 'react';
import {
  computeYamlLineDiff,
  type FleetYamlDiffLineType,
} from '../../lib/fleet-yaml-diff';
import {
  computeYamlSemanticDiff,
  type FleetSemanticChangeType,
  type FleetSemanticDiffEntry,
} from '../../lib/fleet-yaml-semantic-diff';

export type FleetYamlDiffMode = 'semantic' | 'line';

interface FleetYamlDiffViewerProps {
  previousYaml: string;
  currentYaml: string;
  previousRevisionId: string;
  currentRevisionId: string;
  previousLabel?: string;
  currentLabel?: string;
  defaultMode?: FleetYamlDiffMode;
  embedded?: boolean;
  maxHeightClass?: string;
}

const LINE_ROW_STYLE: Record<FleetYamlDiffLineType, string> = {
  unchanged: '',
  added: 'bg-neon-green/10 text-foreground',
  removed: 'bg-critical/10 text-foreground',
};

const LINE_MARKER_STYLE: Record<FleetYamlDiffLineType, string> = {
  unchanged: 'text-muted-foreground',
  added: 'font-semibold text-neon-green',
  removed: 'font-semibold text-critical',
};

const LINE_MARKER_CHAR: Record<FleetYamlDiffLineType, string> = {
  unchanged: ' ',
  added: '+',
  removed: '-',
};

const SEMANTIC_BADGE_STYLE: Record<FleetSemanticChangeType, string> = {
  added: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  modified: 'border-amber/40 bg-amber/10 text-amber',
  removed: 'border-critical/35 bg-critical/10 text-critical',
};

export function FleetYamlDiffViewer({
  previousYaml,
  currentYaml,
  previousRevisionId,
  currentRevisionId,
  previousLabel,
  currentLabel,
  defaultMode = 'semantic',
  embedded = false,
  maxHeightClass = 'min-h-[280px] max-h-[60vh]',
}: FleetYamlDiffViewerProps) {
  const [mode, setMode] = useState<FleetYamlDiffMode>(defaultMode);

  const semanticDiff = useMemo(
    () => computeYamlSemanticDiff(previousYaml, currentYaml),
    [previousYaml, currentYaml]
  );
  const lineDiff = useMemo(
    () => computeYamlLineDiff(previousYaml, currentYaml),
    [previousYaml, currentYaml]
  );

  const effectiveMode: FleetYamlDiffMode = semanticDiff.parseError
    ? 'line'
    : mode;

  const groupedSemantic = useMemo(() => {
    const groups = new Map<string, FleetSemanticDiffEntry[]>();
    for (const entry of semanticDiff.entries) {
      const bucket = groups.get(entry.section) ?? [];
      bucket.push(entry);
      groups.set(entry.section, bucket);
    }
    return Array.from(groups.entries());
  }, [semanticDiff.entries]);

  const leftTag = previousLabel ?? `Previous ${previousRevisionId.slice(0, 8)}`;
  const rightTag = currentLabel ?? `Current ${currentRevisionId.slice(0, 8)}`;

  return (
    <div
      className={
        embedded
          ? 'overflow-hidden bg-background'
          : 'overflow-hidden rounded-lg border border-border bg-surface-1'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2/80 px-3 py-2 font-mono text-xs">
        <span className="truncate font-medium text-foreground">
          {leftTag} → {rightTag}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Diff view mode"
            className="inline-flex rounded border border-border bg-background p-0.5 font-sans"
          >
            {(
              [
                { id: 'semantic', label: 'Semantic' },
                { id: 'line', label: 'Line Diff' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={effectiveMode === opt.id}
                disabled={opt.id === 'semantic' && semanticDiff.parseError}
                onClick={() => setMode(opt.id)}
                className={`h-6 cursor-pointer rounded px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                  effectiveMode === opt.id
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {effectiveMode === 'semantic' ? (
            <div className="flex items-center gap-1.5 tabular-nums">
              <span className="rounded border border-neon-green/35 bg-neon-green/10 px-1.5 py-0.5 text-neon-green">
                +{semanticDiff.addedCount}
              </span>
              <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 text-amber">
                ~{semanticDiff.modifiedCount}
              </span>
              <span className="rounded border border-critical/35 bg-critical/10 px-1.5 py-0.5 text-critical">
                -{semanticDiff.removedCount}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 tabular-nums">
              <span className="rounded border border-neon-green/35 bg-neon-green/10 px-1.5 py-0.5 text-neon-green">
                +{lineDiff.addedCount}
              </span>
              <span className="rounded border border-critical/35 bg-critical/10 px-1.5 py-0.5 text-critical">
                -{lineDiff.removedCount}
              </span>
            </div>
          )}
        </div>
      </div>

      {effectiveMode === 'semantic' ? (
        semanticDiff.entries.length === 0 ? (
          <div className="px-3.5 py-6 text-xs text-muted-foreground">
            No functional config changes (formatting or comments only).
          </div>
        ) : (
          <div
            className={`custom-scrollbar divide-y divide-border overflow-auto bg-background text-xs ${maxHeightClass}`}
          >
            {groupedSemantic.map(([section, items]) => (
              <div key={section}>
                <div className="border-b border-border bg-surface-2/40 px-3.5 py-1.5 font-mono font-semibold uppercase tracking-wider text-muted-foreground">
                  {section}
                </div>
                <ul className="divide-y divide-border">
                  {items.map((item) => (
                    <li
                      key={`${item.changeType}-${item.path}`}
                      className="flex flex-wrap items-start justify-between gap-2 px-3.5 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-xs font-medium uppercase ${SEMANTIC_BADGE_STYLE[item.changeType]}`}
                        >
                          {item.changeType}
                        </span>
                        <span className="break-all font-mono text-foreground">
                          {item.path}
                        </span>
                      </div>
                      <div className="min-w-0 text-right font-mono text-muted-foreground">
                        {item.changeType === 'modified' ? (
                          <span>
                            <span className="text-critical">{item.before}</span>
                            {' → '}
                            <span className="text-neon-green">
                              {item.after}
                            </span>
                          </span>
                        ) : item.changeType === 'added' ? (
                          <span className="text-neon-green">{item.after}</span>
                        ) : (
                          <span className="text-critical">{item.before}</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )
      ) : (
        <>
          {lineDiff.addedCount === 0 && lineDiff.removedCount === 0 ? (
            <div className="border-b border-border bg-surface-2/30 px-3.5 py-2 text-xs text-muted-foreground">
              No textual differences between current and previous revisions.
            </div>
          ) : null}
          <div
            className={`custom-scrollbar overflow-auto bg-background py-2 font-mono text-xs ${maxHeightClass}`}
          >
            {lineDiff.lines.map((line, index) => (
              <div
                key={`${line.type}-${line.oldLine ?? 'x'}-${line.newLine ?? 'y'}-${index}`}
                className={`flex px-3 py-0.5 leading-5 ${LINE_ROW_STYLE[line.type]}`}
              >
                <span className="w-9 shrink-0 select-none pr-2 text-right tabular-nums text-muted-foreground">
                  {line.oldLine ?? ''}
                </span>
                <span className="w-9 shrink-0 select-none pr-2 text-right tabular-nums text-muted-foreground">
                  {line.newLine ?? ''}
                </span>
                <span
                  className={`w-4 shrink-0 select-none text-center ${LINE_MARKER_STYLE[line.type]}`}
                >
                  {LINE_MARKER_CHAR[line.type]}
                </span>
                <pre className="whitespace-pre text-foreground">
                  {line.text || ' '}
                </pre>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
