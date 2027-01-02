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
import {
  DEFAULT_POLICY_KEY_SUGGESTIONS,
  DEFAULT_POLICY_VALUE_SUGGESTIONS,
  PolicySelectorSection,
  toInitialPolicyRows,
} from './policy-selector-section';

interface PolicyFormModalProps {
  editingPolicy: FleetPolicyView | null;
  existingPolicies: FleetPolicySummaryItem[];
  onClose: () => void;
  onSaved: (_policyId: string) => void;
}

export function PolicyFormModal({
  editingPolicy,
  existingPolicies,
  onClose,
  onSaved,
}: PolicyFormModalProps) {
  const nameId = useId();
  const isEdit = Boolean(editingPolicy);

  const [name, setName] = useState(editingPolicy?.name ?? '');
  const [enabled, setEnabled] = useState(editingPolicy?.enabled ?? true);
  const [priorityStr, setPriorityStr] = useState(
    String(editingPolicy?.priority ?? 0)
  );
  const [selectorCel, setSelectorCel] = useState(
    editingPolicy?.selector_cel ?? ''
  );
  const [clearSelectorCel, setClearSelectorCel] = useState(false);
  const [rows, setRows] = useState<SelectorRow[]>(() =>
    toInitialPolicyRows(editingPolicy)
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
      Array.from(
        new Set([...DEFAULT_POLICY_KEY_SUGGESTIONS, ...liveKeySuggestions])
      ),
    [liveKeySuggestions]
  );

  const valueSuggestionsByKey = useMemo(() => {
    const merged: Record<string, string[]> = {};
    const keys = new Set([
      ...Object.keys(DEFAULT_POLICY_VALUE_SUGGESTIONS),
      ...Object.keys(liveValueSuggestions),
    ]);
    for (const key of keys) {
      merged[key] = Array.from(
        new Set([
          ...(DEFAULT_POLICY_VALUE_SUGGESTIONS[key] ?? []),
          ...(liveValueSuggestions[key] ?? []),
        ])
      );
    }
    return merged;
  }, [liveValueSuggestions]);

  const createMutation = useCreateFleetPolicyMutation();
  const updateMutation = useUpdateFleetPolicyMutation();

  const cleanCel = clearSelectorCel ? '' : selectorCel.trim();
  const parsedPriority =
    priorityStr.trim() === '' ? 0 : Number(priorityStr.trim());
  const priorityError =
    !Number.isInteger(parsedPriority) ||
    parsedPriority < -1000 ||
    parsedPriority > 10000
      ? 'Priority must be an integer between -1000 and 10000.'
      : null;

  const { selector, selectorValid } = useMemo(() => {
    const map: FleetPolicySelector = {};
    let valid = rows.length > 0 || cleanCel.length > 0;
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
  }, [cleanCel.length, rows]);

  const isPending = createMutation.isPending || updateMutation.isPending;
  const canSubmit =
    name.trim().length > 0 &&
    selectorValid &&
    !priorityError &&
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
            selector,
            ...(rows.length === 0 ? { clear_selector: true } : {}),
            ...(clearSelectorCel
              ? { clear_selector_cel: true }
              : cleanCel
                ? { selector_cel: cleanCel }
                : {}),
            ...(parsedPriority !== (editingPolicy.priority ?? 0)
              ? { priority: parsedPriority }
              : {}),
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
        selector,
        ...(cleanCel ? { selector_cel: cleanCel } : {}),
        ...(parsedPriority !== 0 ? { priority: parsedPriority } : {}),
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

          <div className="space-y-2 rounded-md border border-border bg-background p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-foreground">
                Exact Key-Value Selector
              </span>
              <span className="text-muted-foreground">
                Precedence: priority, keys, updated_at
              </span>
            </div>

            <PolicySelectorBuilder
              rows={rows}
              keySuggestions={keySuggestions}
              valueSuggestionsByKey={valueSuggestionsByKey}
              onChange={setRows}
            />
          </div>

          <PolicySelectorSection
            priority={priorityStr}
            selectorCel={selectorCel}
            clearSelectorCel={clearSelectorCel}
            hadInitialCel={Boolean(editingPolicy?.selector_cel)}
            priorityError={priorityError}
            onPriorityChange={setPriorityStr}
            onSelectorCelChange={setSelectorCel}
            onClearSelectorCelChange={setClearSelectorCel}
          />

          <PolicyRevisionPicker
            value={desiredRevisionId}
            onChange={setDesiredRevisionId}
          />
        </div>

        <PolicyPreviewPane
          selector={selector}
          desiredRevisionId={desiredRevisionId}
          editingPolicyId={editingPolicy?.policy_id}
          enabled={enabled}
          priority={priorityError ? 0 : parsedPriority}
          selectorCel={cleanCel}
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
