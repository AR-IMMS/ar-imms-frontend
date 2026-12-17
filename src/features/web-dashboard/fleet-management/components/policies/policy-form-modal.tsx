'use client';

import { useCallback, useId, useMemo, useState } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import { Switch } from '@/components/ui/switch';
import {
  useCreateFleetPolicyMutation,
  useUpdateFleetPolicyMutation,
} from '@/hooks/fleet/use-fleet-rollout-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  FleetPolicySelector,
  FleetPolicySummaryItem,
  FleetPolicyView,
} from '@/types/fleet-rollout';
import { PolicyPreviewPane } from './policy-preview-pane';
import { PolicyRevisionPicker } from './policy-revision-picker';
import {
  PolicySelectorBuilder,
  type SelectorRow,
} from './policy-selector-builder';

interface PolicyFormModalProps {
  editingPolicy: FleetPolicyView | null;
  existingPolicies: FleetPolicySummaryItem[];
  onClose: () => void;
  onSaved: (_policyId: string) => void;
}

const DEFAULT_KEY_SUGGESTIONS = ['os', 'env', 'region', 'rack', 'role'];
const DEFAULT_VALUE_SUGGESTIONS: Record<string, string[]> = {
  os: ['linux', 'windows'],
  env: ['prod', 'staging', 'dev'],
};

function toInitialRows(policy: FleetPolicyView | null): SelectorRow[] {
  const entries = Object.entries(policy?.selector ?? {});
  if (entries.length === 0) {
    return [{ id: 'row-0', key: 'os', value: 'linux' }];
  }
  return entries.map(([key, value], index) => ({
    id: `row-${index}`,
    key,
    value,
  }));
}

export function PolicyFormModal({
  editingPolicy,
  existingPolicies,
  onClose,
  onSaved,
}: PolicyFormModalProps) {
  const nameId = useId();
  const priorityId = useId();
  const celId = useId();
  const isEdit = Boolean(editingPolicy);

  const [name, setName] = useState(editingPolicy?.name ?? '');
  const [enabled, setEnabled] = useState(editingPolicy?.enabled ?? true);
  const [priority, setPriority] = useState<number>(
    editingPolicy?.priority ?? 0
  );
  const [selectorMode, setSelectorMode] = useState<'exact' | 'cel'>(() =>
    editingPolicy?.selector_cel ? 'cel' : 'exact'
  );
  const [selectorCel, setSelectorCel] = useState(
    editingPolicy?.selector_cel ?? ''
  );
  const [rows, setRows] = useState<SelectorRow[]>(() =>
    toInitialRows(editingPolicy)
  );
  const [desiredRevisionId, setDesiredRevisionId] = useState(
    editingPolicy?.desired_revision_id ?? ''
  );
  const [liveKeySuggestions, setLiveKeySuggestions] = useState<string[]>([]);
  const [liveValueSuggestions, setLiveValueSuggestions] = useState<
    Record<string, string[]>
  >({});

  const handleSuggestionsChange = useCallback(
    (keys: string[], valuesByKey: Record<string, string[]>) => {
      setLiveKeySuggestions(keys);
      setLiveValueSuggestions(valuesByKey);
    },
    []
  );

  const keySuggestions = useMemo(
    () =>
      Array.from(new Set([...DEFAULT_KEY_SUGGESTIONS, ...liveKeySuggestions])),
    [liveKeySuggestions]
  );

  const valueSuggestionsByKey = useMemo(() => {
    const merged: Record<string, string[]> = {};
    const keys = new Set([
      ...Object.keys(DEFAULT_VALUE_SUGGESTIONS),
      ...Object.keys(liveValueSuggestions),
    ]);
    for (const key of keys) {
      merged[key] = Array.from(
        new Set([
          ...(DEFAULT_VALUE_SUGGESTIONS[key] ?? []),
          ...(liveValueSuggestions[key] ?? []),
        ])
      );
    }
    return merged;
  }, [liveValueSuggestions]);

  const createMutation = useCreateFleetPolicyMutation();
  const updateMutation = useUpdateFleetPolicyMutation();

  const { selector, selectorValid } = useMemo(() => {
    if (selectorMode === 'cel') {
      return { selector: {} as FleetPolicySelector, selectorValid: true };
    }
    const map: FleetPolicySelector = {};
    let valid = rows.length > 0;
    for (const row of rows) {
      const k = row.key.trim();
      const v = row.value.trim();
      if (!k || !v || k in map) {
        valid = false;
      } else {
        map[k] = v;
      }
    }
    return { selector: map, selectorValid: valid };
  }, [rows, selectorMode]);

  const trimmedCel = selectorCel.trim();
  const celValid =
    selectorMode !== 'cel' ||
    (trimmedCel.length > 0 && trimmedCel.length <= 512);
  const priorityValid =
    Number.isInteger(priority) && priority >= -1000 && priority <= 10000;

  const isPending = createMutation.isPending || updateMutation.isPending;
  const canSubmit =
    name.trim().length > 0 &&
    selectorValid &&
    celValid &&
    priorityValid &&
    Boolean(desiredRevisionId) &&
    !isPending;

  function handleSubmit() {
    if (!canSubmit) {
      return;
    }

    if (editingPolicy) {
      updateMutation.mutate(
        {
          policyId: editingPolicy.policy_id,
          payload: {
            name: name.trim(),
            selector: selectorMode === 'exact' ? selector : undefined,
            clear_selector: selectorMode === 'cel',
            selector_cel: selectorMode === 'cel' ? trimmedCel : undefined,
            clear_selector_cel:
              selectorMode === 'exact' && Boolean(editingPolicy.selector_cel),
            priority,
            desired_revision_id: desiredRevisionId,
            enabled,
          },
        },
        {
          onSuccess: (res) => onSaved(res.data.policy.policy_id),
        }
      );
      return;
    }

    createMutation.mutate(
      {
        name: name.trim(),
        selector: selectorMode === 'exact' ? selector : {},
        selector_cel: selectorMode === 'cel' ? trimmedCel : undefined,
        priority,
        desired_revision_id: desiredRevisionId,
        enabled,
      },
      {
        onSuccess: (res) => onSaved(res.data.policy_id),
      }
    );
  }

  const activeError = createMutation.error ?? updateMutation.error;
  const errorMessage = activeError
    ? isApiError(activeError)
      ? activeError.message
      : 'Failed to save policy.'
    : null;

  return (
    <ModalLayout
      title={isEdit ? `Edit Policy · ${editingPolicy?.name}` : 'Create Policy'}
      maxWidth="max-w-5xl"
      isPending={isPending}
      onClose={onClose}
    >
      <div className="custom-scrollbar grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-2">
        <div className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label
              htmlFor={nameId}
              className="block font-medium text-foreground"
            >
              Policy Name
            </label>
            <input
              id={nameId}
              type="text"
              maxLength={128}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. prod-linux-host-metrics"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2.5">
            <div>
              <div className="font-medium text-foreground">Policy Enabled</div>
              <div className="text-muted-foreground">
                Continuously reconciles matching non-MANUAL agents.
              </div>
            </div>
            <Switch
              checked={enabled}
              aria-label="Enable policy"
              onCheckedChange={(checked) => setEnabled(Boolean(checked))}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={priorityId}
              className="block font-medium text-foreground"
            >
              Priority (-1000 to 10000)
            </label>
            <input
              id={priorityId}
              type="number"
              min={-1000}
              max={10000}
              step={1}
              value={priority}
              onChange={(event) => {
                const parsed = Number.parseInt(event.target.value, 10);
                setPriority(Number.isNaN(parsed) ? 0 : parsed);
              }}
              className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p className="text-muted-foreground">
              Higher priority wins before selector specificity when multiple
              enabled policies match.
            </p>
          </div>

          <div className="space-y-2 rounded-md border border-border bg-background p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-foreground">Selector Mode</span>
              <div className="inline-flex rounded-md border border-border bg-surface-1 p-0.5">
                <button
                  type="button"
                  onClick={() => setSelectorMode('exact')}
                  className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    selectorMode === 'exact'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Exact Key-Value
                </button>
                <button
                  type="button"
                  onClick={() => setSelectorMode('cel')}
                  className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    selectorMode === 'cel'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  CEL Expression
                </button>
              </div>
            </div>

            {selectorMode === 'exact' ? (
              <PolicySelectorBuilder
                rows={rows}
                keySuggestions={keySuggestions}
                valueSuggestionsByKey={valueSuggestionsByKey}
                onChange={setRows}
              />
            ) : (
              <div className="space-y-1.5">
                <label
                  htmlFor={celId}
                  className="block font-medium text-foreground"
                >
                  CEL Selector Expression
                </label>
                <textarea
                  id={celId}
                  rows={3}
                  maxLength={512}
                  value={selectorCel}
                  onChange={(event) => setSelectorCel(event.target.value)}
                  placeholder="os == 'linux' && arch == 'arm64' && tags['tier'] == 'prod'"
                  className="w-full rounded-md border border-input bg-surface-1 p-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <p className="text-muted-foreground">
                  Available variables: <code className="font-mono">os</code>,{' '}
                  <code className="font-mono">arch</code>,{' '}
                  <code className="font-mono">env</code>,{' '}
                  <code className="font-mono">hostname</code>,{' '}
                  <code className="font-mono">tags[&apos;key&apos;]</code>.
                </p>
              </div>
            )}
          </div>

          <PolicyRevisionPicker
            value={desiredRevisionId}
            onChange={setDesiredRevisionId}
          />
        </div>

        <PolicyPreviewPane
          selector={selector}
          selectorCel={selectorMode === 'cel' ? trimmedCel : undefined}
          desiredRevisionId={desiredRevisionId}
          editingPolicyId={editingPolicy?.policy_id}
          enabled={enabled}
          existingPolicies={existingPolicies}
          onSuggestionsChange={handleSuggestionsChange}
        />
      </div>

      {errorMessage ? (
        <div className="border-t border-border bg-background px-6 py-2.5">
          <p role="alert" className="text-xs text-critical">
            {errorMessage}
          </p>
        </div>
      ) : null}

      <div className="flex justify-end gap-2 border-t border-border bg-surface-1 px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          disabled={isPending}
          className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Policy'}
        </button>
      </div>
    </ModalLayout>
  );
}
