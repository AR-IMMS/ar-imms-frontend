'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, KeyRound } from 'lucide-react';

interface FleetEnvVarsListProps {
  envVars?: string[];
  configuredKeys?: readonly string[];
  emptyLabel?: string;
}

export function FleetEnvVarsList({
  envVars,
  configuredKeys,
  emptyLabel = 'No runtime environment variables referenced.',
}: FleetEnvVarsListProps) {
  const [copiedVar, setCopiedVar] = useState<string | null>(null);
  const items = envVars ?? [];
  const configuredSet = useMemo(
    () => (configuredKeys ? new Set(configuredKeys) : null),
    [configuredKeys]
  );

  useEffect(() => {
    if (!copiedVar) {
      return;
    }
    const timer = window.setTimeout(() => setCopiedVar(null), 1200);
    return () => window.clearTimeout(timer);
  }, [copiedVar]);

  async function handleCopySetCommand(varName: string) {
    const command = `printf '%s' '<VALUE>' | agentctl env set ${varName}`;
    try {
      await navigator.clipboard.writeText(command);
      setCopiedVar(varName);
    } catch {
      setCopiedVar(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="px-3.5 py-3 text-xs text-muted-foreground">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="divide-y divide-border text-xs">
      {items.map((envVar) => {
        const isCopied = copiedVar === envVar;
        const isConfigured = configuredSet?.has(envVar);
        return (
          <div
            key={envVar}
            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <KeyRound
                className="size-3.5 shrink-0 text-amber"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <code className="truncate font-mono font-semibold text-foreground">
                {`\${env:${envVar}}`}
              </code>
              {configuredSet ? (
                <span
                  className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-xs font-medium ${
                    isConfigured
                      ? 'border-neon-green/35 bg-neon-green/10 text-neon-green'
                      : 'border-critical/35 bg-critical/10 text-critical'
                  }`}
                >
                  {isConfigured ? 'Configured' : 'Not set'}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => void handleCopySetCommand(envVar)}
              title={`Copy: printf '%s' '<VALUE>' | agentctl env set ${envVar}`}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded border border-border bg-background px-2 font-mono text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isCopied ? (
                <>
                  <Check
                    className="size-3 text-neon-green"
                    aria-hidden="true"
                  />
                  <span className="text-neon-green">Copied CLI</span>
                </>
              ) : (
                <>
                  <Copy className="size-3" aria-hidden="true" />
                  <span>agentctl env set</span>
                </>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}
