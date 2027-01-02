'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Code2,
  GitBranch,
  Layers,
  Loader2,
  Lock,
  Monitor,
  Pencil,
  Save,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { FleetConfigurationPlatform } from '@/types/fleet-config';
import type { ConfigBuilderMode } from '../../lib/fleet-config-builder-utils';
import { FLEET_ROUTES } from '../../lib/fleet-ui-constants';

interface ConfigBuilderTopBarProps {
  isEdit: boolean;
  configId?: string;
  targetVersion: number;
  name: string;
  description: string;
  platform: FleetConfigurationPlatform;
  activeMode: ConfigBuilderMode;
  canValidate: boolean;
  canSave: boolean;
  isValidated: boolean;
  isValidating: boolean;
  isSaving: boolean;
  saveBlockerReason: string | null;
  onNameChange: (_next: string) => void;
  onDescriptionChange: (_next: string) => void;
  onPlatformChange: (_next: FleetConfigurationPlatform) => void;
  onModeChange: (_next: ConfigBuilderMode) => void;
  onValidate: () => void;
  onSave: () => void;
}

const MODE_OPTIONS: ReadonlyArray<{
  id: ConfigBuilderMode;
  label: string;
  icon: typeof Layers;
}> = [
  { id: 'templates', label: 'Templates', icon: Layers },
  { id: 'visual', label: 'Visual Builder', icon: GitBranch },
  { id: 'yaml', label: 'Raw YAML', icon: Code2 },
];

export function ConfigBuilderTopBar({
  isEdit,
  configId,
  targetVersion,
  name,
  description,
  platform,
  activeMode,
  canValidate,
  canSave,
  isValidated,
  isValidating,
  isSaving,
  saveBlockerReason,
  onNameChange,
  onDescriptionChange,
  onPlatformChange,
  onModeChange,
  onValidate,
  onSave,
}: ConfigBuilderTopBarProps) {
  const [descOpen, setDescOpen] = useState(false);

  return (
    <header className="shrink-0 border-b border-border bg-surface-1">
      <div className="border-b border-border/70 px-4 py-1.5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
        >
          <Link
            href={FLEET_ROUTES.configurations}
            className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Configuration Library</span>
          </Link>
          <span aria-hidden="true">/</span>
          {isEdit && configId ? (
            <>
              <Link
                href={FLEET_ROUTES.configurationDetail(configId)}
                className="font-mono font-medium transition-colors hover:text-foreground"
              >
                {name || 'Configuration'}
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-foreground">
                Edit v{targetVersion}
              </span>
            </>
          ) : (
            <span className="font-medium text-foreground">
              New Configuration
            </span>
          )}
        </nav>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <div className="relative flex items-center gap-1.5">
            {isEdit ? (
              <div className="flex items-center gap-2 rounded-md border border-border bg-background/70 px-3 py-1.5">
                <span className="max-w-[240px] truncate font-mono text-xs font-semibold text-foreground">
                  {name || 'Loading…'}
                </span>
                <span className="rounded border border-primary/35 bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-primary">
                  v{targetVersion}
                </span>
              </div>
            ) : (
              <input
                type="text"
                required
                value={name}
                maxLength={128}
                aria-label="Configuration name"
                placeholder="linux-prod-base *"
                onChange={(event) => onNameChange(event.target.value)}
                className={`h-8.5 w-52 rounded-md border bg-background px-3 font-mono text-xs font-semibold text-foreground placeholder:font-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-60 ${
                  name.trim().length === 0 ? 'border-amber/60' : 'border-input'
                }`}
              />
            )}

            {!isEdit ? (
              <button
                type="button"
                onClick={() => setDescOpen((open) => !open)}
                aria-label="Edit configuration description"
                aria-expanded={descOpen}
                title={
                  description.trim()
                    ? `Description: ${description}`
                    : 'Add description'
                }
                className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  descOpen || description.trim()
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                <Pencil className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}

            {descOpen && !isEdit ? (
              <div className="absolute left-0 top-10 z-30 w-72 space-y-2 rounded-lg border border-border bg-surface-1 p-3 shadow-xl">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="builder-description-popover"
                    className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Description
                  </label>
                  <button
                    type="button"
                    onClick={() => setDescOpen(false)}
                    aria-label="Close description editor"
                    className="inline-flex size-5 cursor-pointer items-center justify-center rounded text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
                <textarea
                  id="builder-description-popover"
                  value={description}
                  maxLength={256}
                  rows={3}
                  placeholder="Describe what hosts or services use this configuration…"
                  onChange={(event) => onDescriptionChange(event.target.value)}
                  className="w-full resize-none rounded-md border border-input bg-background p-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="font-mono tabular-nums">
                    {description.length}/256
                  </span>
                  <button
                    type="button"
                    onClick={() => setDescOpen(false)}
                    className="cursor-pointer rounded bg-primary/15 px-2 py-0.5 font-medium text-primary hover:bg-primary/25"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div
            role="group"
            aria-label="Target platform"
            title={
              isEdit
                ? 'Target platform is immutable after configuration creation.'
                : 'Select target OS for compatibility validation'
            }
            className="inline-flex items-center overflow-hidden rounded-md border border-border bg-background p-0.5"
          >
            {(['linux', 'windows'] as const).map((os) => {
              const active = platform === os;
              const Icon = os === 'linux' ? Terminal : Monitor;
              return (
                <button
                  key={os}
                  type="button"
                  disabled={isEdit}
                  aria-pressed={active}
                  onClick={() => onPlatformChange(os)}
                  className={`inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed ${
                    active
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'cursor-pointer text-muted-foreground hover:text-foreground disabled:opacity-45'
                  }`}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                  <span>{os === 'linux' ? 'Linux' : 'Windows'}</span>
                  {isEdit && active ? (
                    <Lock className="size-3 opacity-80" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Config Builder mode"
          className="inline-flex items-center rounded-md border border-border bg-background p-0.5"
        >
          {MODE_OPTIONS.map(({ id, label, icon: Icon }) => {
            const active = activeMode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onModeChange(id)}
                className={`inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground'
                }`}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canValidate}
            onClick={onValidate}
            className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isValidating ? (
              <Loader2
                className="size-3.5 animate-spin text-primary"
                aria-hidden="true"
              />
            ) : isValidated ? (
              <Check
                className="size-3.5 text-emerald-400 light:text-emerald-700"
                aria-hidden="true"
              />
            ) : (
              <ShieldCheck
                className="size-3.5 text-primary"
                aria-hidden="true"
              />
            )}
            <span>{isValidated ? 'Validated' : 'Validate'}</span>
          </button>

          <button
            type="button"
            disabled={!canSave}
            title={saveBlockerReason ?? undefined}
            onClick={onSave}
            className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-3.5" aria-hidden="true" />
            )}
            <span>{isSaving ? 'Saving…' : `Save v${targetVersion}`}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
