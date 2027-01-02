'use client';

import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { buildReEnrollCliCommand } from '../../lib/fleet-invitation-utils';
import { buildEnrollCliCommand } from '../../lib/fleet-ui-constants';

export type EnrollCommandOsTab = 'linux' | 'windows';

interface EnrollCommandBoxProps {
  flow: 'enroll' | 're-enroll';
  token: string;
  copiedField: 'token' | 'cli' | null;
  onCopy: (_field: 'token' | 'cli', _value: string) => void;
}

const OS_TABS: ReadonlyArray<{ id: EnrollCommandOsTab; label: string }> = [
  { id: 'linux', label: 'Linux (bash)' },
  { id: 'windows', label: 'Windows (PS)' },
];

export function EnrollCommandBox({
  flow,
  token,
  copiedField,
  onCopy,
}: EnrollCommandBoxProps) {
  const [osTab, setOsTab] = useState<EnrollCommandOsTab>('linux');
  const commandText =
    flow === 're-enroll'
      ? buildReEnrollCliCommand(osTab, token)
      : buildEnrollCliCommand(osTab, token);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <Terminal className="size-3.5 text-primary" aria-hidden="true" />
        <span>
          {flow === 're-enroll'
            ? 'Run on existing host to re-enroll'
            : 'Run on target host'}
        </span>
      </div>
      <div className="overflow-hidden rounded-lg border border-border">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2 px-3 py-1.5">
          <div
            role="tablist"
            aria-label={
              flow === 're-enroll'
                ? 'Re-enrollment command OS'
                : 'Enrollment command OS'
            }
            className="inline-flex flex-wrap items-center gap-1"
          >
            {OS_TABS.map((tab) => {
              const active = osTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setOsTab(tab.id)}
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
          {flow === 're-enroll' ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Run on the existing host to re-enroll without reinstalling, or run
              interactive{' '}
              <code className="rounded border border-border bg-surface-2 px-1 py-0.5 font-mono text-foreground">
                agentctl enroll
              </code>{' '}
              and paste the token above.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
