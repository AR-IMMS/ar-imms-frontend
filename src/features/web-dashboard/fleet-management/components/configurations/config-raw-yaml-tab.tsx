'use client';

import { Check, Copy, FileCode2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';

interface ConfigRawYamlTabProps {
  configName: string;
  version: number | null;
  sha256: string;
  changeNote: string | null;
  createdBy: string;
  createdAt: string;
  rawYaml: string;
}

export function ConfigRawYamlTab({
  configName,
  version,
  sha256,
  changeNote,
  createdBy,
  createdAt,
  rawYaml,
}: ConfigRawYamlTabProps) {
  const [copiedHash, setCopiedHash] = useState(false);

  useEffect(() => {
    if (!copiedHash) return;
    const timer = window.setTimeout(() => setCopiedHash(false), 1200);
    return () => window.clearTimeout(timer);
  }, [copiedHash]);

  async function handleCopyHash() {
    try {
      await navigator.clipboard.writeText(sha256);
      setCopiedHash(true);
    } catch {
      setCopiedHash(false);
    }
  }

  const versionLabel = version !== null ? `v${version}` : sha256.slice(0, 7);
  const safeName = configName.replace(/[^a-zA-Z0-9._-]+/g, '-');
  const filename = `${safeName}-${versionLabel}.yaml`;

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-lg border border-border bg-surface-1">
        <div className="space-y-1.5 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Change Note
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-primary">
              <FileCode2 className="size-3" aria-hidden="true" />
              {versionLabel}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-foreground">
            {changeNote?.trim() || 'No change note recorded for this version.'}
          </p>
        </div>

        <dl className="flex flex-col divide-y divide-border/70 border-t border-border bg-background/50 sm:flex-row sm:divide-x sm:divide-y-0">
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-2.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              SHA-256
            </dt>
            <dd className="flex items-center gap-1.5 font-mono text-xs">
              <span title={sha256} className="tabular-nums text-foreground/90">
                {sha256.slice(0, 12)}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyHash()}
                aria-label="Copy revision SHA-256"
                title={copiedHash ? 'Copied' : 'Copy full SHA-256'}
                className="inline-flex size-5 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                {copiedHash ? (
                  <Check
                    className="size-3 text-neon-green"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy className="size-3" aria-hidden="true" />
                )}
              </button>
            </dd>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-2.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Created At
            </dt>
            <dd className="font-mono text-xs tabular-nums text-foreground/90">
              {formatFleetTimestamp(createdAt)}
            </dd>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-2.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Created By
            </dt>
            <dd className="flex items-center">
              <FleetActorIdentity actorId={createdBy} layout="compact" />
            </dd>
          </div>
        </dl>
      </div>

      <FleetCodeViewer
        title={filename}
        downloadFilename={filename}
        content={rawYaml}
        language="yaml"
        maxHeightClass="min-h-[420px] max-h-[68vh]"
      />
    </div>
  );
}
