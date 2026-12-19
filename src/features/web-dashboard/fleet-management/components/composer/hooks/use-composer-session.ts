'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useCompileFleetRevisionMutation,
  useCreateRawFleetRevisionMutation,
  useDryRunFleetComposeMutation,
  useValidateRawFleetYamlMutation,
} from '@/hooks/fleet/use-fleet-config-mutations';
import { useFleetCatalogComponentsQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  FleetCatalogComponent,
  FleetComponentRef,
  FleetTemplateInstantiateResult,
} from '@/types/fleet-config';
import {
  useFleetStore,
  type ComposerModalState,
} from '../../../hooks/useFleetStore';
import {
  countGraphNodes,
  createGraphFingerprint,
  isGraphDeployable,
} from '../../../lib/fleet-composer-graph';
import {
  describePreservedRawBlocks,
  hasPreservedRawBlocks,
  parseYamlForComposerSync,
  serializeComposerToYaml,
} from '../../../lib/fleet-composer-yaml-sync';
import {
  findYamlSecretFindings,
  inspectYamlSyntax,
} from '../../../lib/fleet-yaml-ast';
import type {
  ComposerPreviewStatus,
  ComposerYamlPaneMode,
} from '../composer-preview-pane';
import type { ComposerMode } from '../composer-toolbar';
import { useComposerDraft } from './use-composer-draft';

const EMPTY_CATALOG: FleetCatalogComponent[] = [];
const YAML_SYNC_DEBOUNCE_MS = 250;

/** Orchestrates Visual Composer state, 2-way YAML sync, and hybrid/composer validation & save. */
export function useComposerSession(initialState: ComposerModalState) {
  const closeComposerModal = useFleetStore((s) => s.closeComposerModal);
  const openRawYamlModal = useFleetStore((s) => s.openRawYamlModal);
  const setSelectedRevisionId = useFleetStore((s) => s.setSelectedRevisionId);

  const catalogQuery = useFleetCatalogComponentsQuery();
  const catalog = catalogQuery.data?.data.items ?? EMPTY_CATALOG;
  const {
    graph,
    preservedBlocks,
    workspace,
    addComponent,
    replaceGraph,
    applyYamlSync,
    clearPreservedBlocks,
  } = useComposerDraft(
    catalog,
    initialState.initialGraph,
    initialState.initialPreservedBlocks
  );

  const [description, setDescription] = useState(
    initialState.initialDescription ?? ''
  );
  const [mode, setMode] = useState<ComposerMode>('graph');
  const [yamlMode, setYamlMode] = useState<ComposerYamlPaneMode>('preview');
  const [rawDraftYaml, setRawDraftYaml] = useState('');
  const [dryRunYaml, setDryRunYaml] = useState('');
  const [requiredComponents, setRequiredComponents] = useState<
    FleetComponentRef[]
  >([]);
  const [referencedEnvVars, setReferencedEnvVars] = useState<string[]>([]);
  const [targetOs, setTargetOs] = useState<'all' | 'linux' | 'windows'>('all');
  const [diagnostics, setDiagnostics] = useState<string[]>([]);
  const [validatedFingerprint, setValidatedFingerprint] = useState<
    string | null
  >(null);
  const [switchError, setSwitchError] = useState<string | undefined>();
  const syncTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (syncTimerRef.current !== null)
        window.clearTimeout(syncTimerRef.current);
    },
    []
  );

  const dryRun = useDryRunFleetComposeMutation();
  const compile = useCompileFleetRevisionMutation();
  const validateRaw = useValidateRawFleetYamlMutation();
  const createRaw = useCreateRawFleetRevisionMutation();

  const isHybrid = hasPreservedRawBlocks(preservedBlocks);
  const preservedItems = useMemo(
    () => describePreservedRawBlocks(preservedBlocks),
    [preservedBlocks]
  );
  const liveSerializedYaml = useMemo(
    () => serializeComposerToYaml(graph, preservedBlocks),
    [graph, preservedBlocks]
  );
  const activeYaml =
    yamlMode === 'edit' ? rawDraftYaml : liveSerializedYaml || dryRunYaml;

  const syntaxErrors = useMemo(
    () => (yamlMode === 'edit' ? inspectYamlSyntax(activeYaml) : []),
    [activeYaml, yamlMode]
  );
  const secretFindings = useMemo(
    () => findYamlSecretFindings(activeYaml),
    [activeYaml]
  );

  const fingerprint = `${createGraphFingerprint(graph, description)}|${JSON.stringify(preservedBlocks)}|${yamlMode === 'edit' ? rawDraftYaml : ''}`;
  const isValidated = validatedFingerprint === fingerprint;
  const canValidate =
    syntaxErrors.length === 0 &&
    (isHybrid ? activeYaml.trim().length > 0 : isGraphDeployable(graph));

  const composePayload = {
    composer_json: graph,
    ...(description.trim() ? { description: description.trim() } : {}),
  };

  function handleValidate() {
    if (isHybrid) {
      validateRaw.mutate(
        { raw_yaml: activeYaml },
        {
          onSuccess: ({ data }) => {
            setRequiredComponents(data.required_components);
            setReferencedEnvVars(data.referenced_env_vars ?? []);
            setDiagnostics(data.diagnostics ?? []);
            setValidatedFingerprint(data.valid ? fingerprint : null);
          },
        }
      );
      return;
    }

    dryRun.mutate(composePayload, {
      onSuccess: ({ data }) => {
        setDryRunYaml(data.raw_yaml);
        setRequiredComponents(data.required_components);
        setReferencedEnvVars(data.referenced_env_vars ?? []);
        setDiagnostics(data.diagnostics ?? []);
        setValidatedFingerprint(data.valid ? fingerprint : null);
      },
    });
  }

  function handleSave() {
    if (isHybrid) {
      createRaw.mutate(
        {
          raw_yaml: activeYaml,
          ...(description.trim() ? { description: description.trim() } : {}),
        },
        {
          onSuccess: ({ data }) => {
            setSelectedRevisionId(data.revision_id);
            closeComposerModal();
          },
        }
      );
      return;
    }

    compile.mutate(composePayload, {
      onSuccess: ({ data }) => {
        setSelectedRevisionId(data.revision_id);
        closeComposerModal();
      },
    });
  }

  function handleYamlModeChange(nextMode: ComposerYamlPaneMode) {
    if (nextMode === 'edit' && yamlMode !== 'edit') {
      setRawDraftYaml(liveSerializedYaml || dryRunYaml);
    }
    setYamlMode(nextMode);
  }

  function handleYamlEdit(nextYaml: string) {
    setRawDraftYaml(nextYaml);
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      const synced = parseYamlForComposerSync(nextYaml);
      if (synced.ok) {
        applyYamlSync(synced.data.graph, synced.data.preservedRawBlocks);
      }
    }, YAML_SYNC_DEBOUNCE_MS);
  }

  function handleInstantiated(result: FleetTemplateInstantiateResult) {
    replaceGraph(result.draft_json, {});
    setDryRunYaml(result.raw_yaml_preview);
    setRawDraftYaml(result.raw_yaml_preview);
    setRequiredComponents(result.required_components ?? []);
    setReferencedEnvVars(result.referenced_env_vars ?? []);
    setDiagnostics([]);
    setValidatedFingerprint(null);
    dryRun.reset();
    compile.reset();
    validateRaw.reset();
    createRaw.reset();
  }

  function openRawEditor(sourceYaml: string) {
    openRawYamlModal({
      initialYaml: sourceYaml,
      ...(description.trim() ? { initialDescription: description.trim() } : {}),
      sourceNote: 'Switched from Visual Composer.',
    });
    closeComposerModal();
  }

  async function handleConfirmSwitch() {
    setSwitchError(undefined);
    if (activeYaml.trim()) {
      openRawEditor(activeYaml);
      return;
    }
    if (!isGraphDeployable(graph)) {
      openRawEditor('');
      return;
    }
    try {
      const result = await dryRun.mutateAsync(composePayload);
      openRawEditor(result.data.raw_yaml);
    } catch (error) {
      setSwitchError(
        isApiError(error) ? error.message : 'Unable to compile the draft.'
      );
    }
  }

  const previewStatus: ComposerPreviewStatus = isValidated
    ? 'valid'
    : activeYaml
      ? 'stale'
      : 'idle';

  return {
    closeComposerModal,
    catalogQuery,
    catalog,
    workspace,
    hasDraft: countGraphNodes(graph) > 0,
    description,
    setDescription,
    mode,
    setMode,
    yamlMode,
    activeYaml,
    status: previewStatus,
    canValidate,
    canSave: isValidated && canValidate,
    isValidating: dryRun.isPending || validateRaw.isPending,
    isSaving: compile.isPending || createRaw.isPending,
    saveLabel: isHybrid ? 'Save as Raw YAML' : 'Save Revision',
    preservedItems,
    requiredComponents,
    referencedEnvVars,
    targetOs,
    setTargetOs,
    diagnostics,
    error: isHybrid
      ? (createRaw.error ?? validateRaw.error)
      : (compile.error ?? dryRun.error),
    secretFindings,
    secretWarnings: secretFindings.map((item) => item.path),
    syntaxErrors,
    switchError,
    clearSwitchError: () => setSwitchError(undefined),
    switchPending: dryRun.isPending,
    onAddComponent: (comp: FleetCatalogComponent) => {
      setYamlMode('preview');
      addComponent(comp);
    },
    onDropPreserved: () => {
      clearPreservedBlocks();
      setValidatedFingerprint(null);
      if (yamlMode === 'edit')
        setRawDraftYaml(serializeComposerToYaml(graph, {}));
    },
    onValidate: handleValidate,
    onSave: handleSave,
    onYamlModeChange: handleYamlModeChange,
    onYamlEdit: handleYamlEdit,
    onInstantiated: handleInstantiated,
    onOpenRaw: () => openRawEditor(activeYaml),
    onConfirmSwitch: handleConfirmSwitch,
  };
}
