'use client';

import { useMemo, useState } from 'react';
import { Layers, X } from 'lucide-react';
import {
  useInstantiateFleetTemplateBundleMutation,
  useInstantiateFleetTemplateMutation,
} from '@/hooks/fleet/use-fleet-config-mutations';
import { useFleetTemplateListQuery } from '@/hooks/fleet/use-fleet-config-queries';
import type { FleetTemplateInstantiateResult } from '@/types/fleet-config';
import { FLEET_TEMPLATES_PAGE_LIMIT } from '../../lib/fleet-constants';
import {
  FLEET_STACK_MAX_SELECTION,
  groupTemplatesByStack,
  matchesPlatformFilter,
  type StackTargetOsFilter,
} from '../../lib/fleet-stack-builder-utils';
import { ComposerStackBuilderFooter } from './composer-stack-builder-footer';
import { ComposerStackCard } from './composer-stack-card';

interface ComposerTemplatePickerProps {
  isOpen: boolean;
  onClose: () => void;
  hasDraft: boolean;
  targetOs?: StackTargetOsFilter;
  onTargetOsChange?: (_os: StackTargetOsFilter) => void;
  onInstantiated: (_result: FleetTemplateInstantiateResult) => void;
}

const OS_TABS: ReadonlyArray<{ id: StackTargetOsFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'linux', label: 'Linux' },
  { id: 'windows', label: 'Windows' },
];

export function ComposerTemplatePicker({
  isOpen,
  onClose,
  hasDraft,
  targetOs: controlledOs,
  onTargetOsChange,
  onInstantiated,
}: ComposerTemplatePickerProps) {
  const [localOs, setLocalOs] = useState<StackTargetOsFilter>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [paramsById, setParamsById] = useState<
    Record<string, Record<string, unknown>>
  >({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [inheritLive, setInheritLive] = useState(false);

  const activeOs = controlledOs ?? localOs;
  const setActiveOs = onTargetOsChange ?? setLocalOs;

  const templatesQuery = useFleetTemplateListQuery(
    { limit: FLEET_TEMPLATES_PAGE_LIMIT },
    isOpen
  );
  const singleInstantiate = useInstantiateFleetTemplateMutation();
  const bundleInstantiate = useInstantiateFleetTemplateBundleMutation();

  const filteredTemplates = useMemo(() => {
    const items = templatesQuery.data?.data ?? [];
    return items.filter((tpl) =>
      matchesPlatformFilter(tpl.platforms, activeOs)
    );
  }, [activeOs, templatesQuery.data?.data]);
  const stackGroups = useMemo(
    () => groupTemplatesByStack(filteredTemplates),
    [filteredTemplates]
  );

  if (!isOpen) {
    return null;
  }

  const isPending = singleInstantiate.isPending || bundleInstantiate.isPending;
  const activeError = singleInstantiate.error ?? bundleInstantiate.error;
  const atLimit = selectedIds.length >= FLEET_STACK_MAX_SELECTION;

  function toggleTemplate(templateId: string) {
    singleInstantiate.reset();
    bundleInstantiate.reset();
    setSelectedIds((prev) => {
      if (prev.includes(templateId)) {
        return prev.filter((id) => id !== templateId);
      }
      if (prev.length >= FLEET_STACK_MAX_SELECTION) {
        return prev;
      }
      return [...prev, templateId];
    });
  }

  function handleBuildStack() {
    if (selectedIds.length === 0) {
      return;
    }

    if (selectedIds.length === 1) {
      const id = selectedIds[0];
      const params = paramsById[id];
      singleInstantiate.mutate(
        {
          templateId: id,
          payload: {
            ...(params && Object.keys(params).length > 0 ? { params } : {}),
            ...(inheritLive ? { inherit_live: true } : {}),
          },
        },
        {
          onSuccess: ({ data }) => {
            onInstantiated(data);
            onClose();
          },
        }
      );
      return;
    }

    bundleInstantiate.mutate(
      {
        items: selectedIds.map((id) => {
          const params = paramsById[id];
          return {
            template_id: id,
            ...(params && Object.keys(params).length > 0 ? { params } : {}),
          };
        }),
        ...(inheritLive ? { inherit_live: true } : {}),
      },
      {
        onSuccess: ({ data }) => {
          onInstantiated(data);
          onClose();
        },
      }
    );
  }

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stack Builder"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4"
    >
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-border bg-surface-1">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Layers className="size-4 text-primary" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-foreground">
              Stack Builder
            </h3>
            <span className="rounded border border-border bg-background px-2 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
              {selectedIds.length} / {FLEET_STACK_MAX_SELECTION} selected
            </span>
          </div>
          <button
            type="button"
            aria-label="Close Stack Builder"
            onClick={onClose}
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2/40 px-4 py-2">
          <div
            role="tablist"
            aria-label="Target Operating System"
            className="inline-flex rounded-md border border-border bg-background p-0.5 text-xs"
          >
            {OS_TABS.map((tab) => {
              const active = activeOs === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveOs(tab.id)}
                  className={`h-7 cursor-pointer rounded px-2.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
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

          {atLimit ? (
            <span className="font-mono text-xs text-amber">
              Max {FLEET_STACK_MAX_SELECTION} templates per bundle
            </span>
          ) : null}
        </div>

        <div className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {templatesQuery.isLoading ? (
            <p className="font-mono text-xs text-muted-foreground">
              Loading starter templates…
            </p>
          ) : stackGroups.length === 0 ? (
            <p className="font-mono text-xs text-muted-foreground">
              No starter templates available for the selected OS filter.
            </p>
          ) : (
            stackGroups.map((group) => (
              <section key={group.stack} className="space-y-2">
                <div className="flex items-center justify-between border-b border-border/60 pb-1">
                  <h4 className="font-mono text-xs font-semibold text-foreground">
                    {group.label}
                  </h4>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {group.items.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {group.items.map((tpl) => {
                    const selected = selectedIds.includes(tpl.template_id);
                    return (
                      <ComposerStackCard
                        key={tpl.template_id}
                        template={tpl}
                        selected={selected}
                        disabledSelection={atLimit}
                        expanded={expandedId === tpl.template_id}
                        params={paramsById[tpl.template_id] ?? {}}
                        onToggleSelect={() => toggleTemplate(tpl.template_id)}
                        onToggleExpand={() =>
                          setExpandedId((cur) =>
                            cur === tpl.template_id ? null : tpl.template_id
                          )
                        }
                        onChangeParams={(next) =>
                          setParamsById((prev) => ({
                            ...prev,
                            [tpl.template_id]: next,
                          }))
                        }
                      />
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>

        <ComposerStackBuilderFooter
          selectedCount={selectedIds.length}
          hasDraft={hasDraft}
          inheritLive={inheritLive}
          isPending={isPending}
          error={activeError}
          onInheritLiveChange={setInheritLive}
          onCancel={onClose}
          onBuild={handleBuildStack}
        />
      </div>
    </div>
  );
}
