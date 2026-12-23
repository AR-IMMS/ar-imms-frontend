'use client';

import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import {
  buildEnrollCliCommand,
  FLEET_REENROLL_CLI_COMMAND,
} from '../../lib/fleet-ui-constants';

export type EnrollCommandTab = 'linux' | 'windows' | 'reenroll';

interface EnrollCommandBoxProps {
  token: string;
  defaultTab: EnrollCommandTab;
  copiedField: 'token' | 'cli' | null;
  onCopy: (_field: 'token' | 'cli', _value: string) => void;
}

const COMMAND_TABS: ReadonlyArray<{ id: EnrollCommandTab; label: string }> = [
  { id: 'linux', label: 'Linux (bash)' },
  { id: 'windows', label: 'Windows (PS)' },
  { id: 'reenroll', label: 'Re-enroll (agentctl)' },
];

export function EnrollCommandBox({
  token,
  defaultTab,
  copiedField,
  onCopy,
}: EnrollCommandBoxProps) {
  const [commandTab, setCommandTab] = useState<EnrollCommandTab>(defaultTab);
  const commandText =
    commandTab === 'reenroll'
      ? FLEET_REENROLL_CLI_COMMAND
      : buildEnrollCliCommand(commandTab, token);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <Terminal className="size-3.5 text-primary" aria-hidden="true" />
        <span>Run on target host</span>
      </div>
      <div className="overflow-hidden rounded-lg border border-border">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2 px-3 py-1.5">
          <div
            role="tablist"
            aria-label="Enrollment command mode"
            className="inline-flex flex-wrap items-center gap-1"
          >
            {COMMAND_TABS.map((tab) => {
              const active = commandTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCommandTab(tab.id)}
                  className={`h-7 cursor-pointer rounded px-2.5 font-mono text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onCopy('cli', commandText)}
            className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded px-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copiedField === 'cli' ? (
              <>
                <Check
                  className="size-3.5 text-neon-green"
                  aria-hidden="true"
                />
                <span className="text-neon-green">Copied</span>
              </>
            ) : (
              <>
                <Copy className="size-3.5" aria-hidden="true" />
                <span>Copy command</span>
              </>
            )}
          </button>
        </div>
        <div className="space-y-2 bg-background p-3.5">
          <pre className="custom-scrollbar overflow-x-auto whitespace-pre font-mono text-xs leading-relaxed text-foreground">
            {commandText}
          </pre>
          {commandTab === 'reenroll' ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Run on the existing host and paste the token above in the
              interactive wizard — no reinstall or local state purge required.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
