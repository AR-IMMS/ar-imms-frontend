'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useCreateFleetConfigurationMutation,
  useCreateFleetConfigurationRevisionMutation,
  useDryRunFleetComposeMutation,
  useValidateRawFleetYamlMutation,
} from '@/hooks/fleet/use-fleet-config-mutations';
import {
  useFleetCatalogComponentsQuery,
  useFleetConfigurationQuery,
} from '@/hooks/fleet/use-fleet-config-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  FleetCatalogComponent,
  FleetComponentRef,
  FleetComposerGraph,
  FleetComposerSignal,
  FleetConfigurationPlatform,
  FleetRawYamlValidationResult,
  FleetTemplateInstantiateResult,
} from '@/types/fleet-config';
import { FLEET_COMPOSER_SIGNALS } from '../../../lib/fleet-composer-constants';
import {
  ensureManagedEgressInGraph,
  isManagedEgressNode,
  MANAGED_EGRESS_LOCKED_FIELDS,
} from '../../../lib/fleet-composer-egress';
import {
  addGraphNode,
  addGraphPipeline,
  countGraphNodes,
  createEmptyComposerGraph,
  getGraphNodes,
  getNodeKey,
  getPipelineKeys,
  isGraphDeployable,
  moveProcessorInPipeline,
  removeGraphNode,
  removeGraphPipeline,
  toggleNodeInPipeline,
  updateGraphNodeConfig,
  type FleetNodeRef,
} from '../../../lib/fleet-composer-graph';
import { serializeComposerToYaml } from '../../../lib/fleet-composer-yaml-sync';
import {
  checkPlatformCompatibility,
  extractComponentRefsFromGraph,
  extractComponentRefsFromYaml,
  extractReferencedEnvVars,
  isComponentCompatibleWithPlatform,
  sanitizeComposerGraphForApi,
  type ConfigBuilderMode,
} from '../../../lib/fleet-config-builder-utils';
import { FLEET_ROUTES } from '../../../lib/fleet-ui-constants';
import {
  replaceSecretFindingWithEnv,
  findYamlSecretFindings,
  inspectYamlSyntax,
  type FleetSecretFinding,
} from '../../../lib/fleet-yaml-ast';

const EMPTY_CATALOG: FleetCatalogComponent[] = [];

export interface UseConfigBuilderSessionProps {
  lifecycle: 'create' | 'edit';
  configId?: string;
  initialMode?: ConfigBuilderMode;
  cloneFromConfigId?: string;
}

export interface DeduplicatedNotice {
  version: number;
  configId: string;
}

export interface YamlPreviewState {
  isOpen: boolean;
  yaml: string;
  isLoading: boolean;
  error: string | null;
}

function findGraphNode(graph: FleetComposerGraph, ref: FleetNodeRef) {
  return getGraphNodes(graph, ref.kind).find(
    (item) => getNodeKey(item) === ref.key
  );
}

function pickCompatibleSignal(
  component: FleetCatalogComponent,
  preferred: FleetComposerSignal
): FleetComposerSignal {
  const supported = component.supported_signals ?? [];
  if (supported.length === 0 || supported.includes(preferred)) {
    return preferred;
  }
  return (
    FLEET_COMPOSER_SIGNALS.find((sig) => supported.includes(sig)) ?? preferred
  );
}

export function useConfigBuilderSession({
  lifecycle,
  configId,
  initialMode,
  cloneFromConfigId,
}: UseConfigBuilderSessionProps) {
  const router = useRouter();
  const isEdit = lifecycle === 'edit';

  const catalogQuery = useFleetCatalogComponentsQuery();
  const catalog = catalogQuery.data?.data.items ?? EMPTY_CATALOG;

  const editConfigQuery = useFleetConfigurationQuery(
    configId ?? '',
    isEdit && Boolean(configId)
  );
  const cloneConfigQuery = useFleetConfigurationQuery(
    cloneFromConfigId ?? '',
    !isEdit && Boolean(cloneFromConfigId)
  );

  const loadedConfig = isEdit
    ? editConfigQuery.data?.data
    : cloneConfigQuery.data?.data;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [platform, setPlatform] = useState<FleetConfigurationPlatform>('linux');
  const [changeNote, setChangeNote] = useState('');
  const [activeMode, setActiveMode] = useState<ConfigBuilderMode>(() => {
    if (isEdit || cloneFromConfigId) {
      return 'yaml';
    }
    return initialMode ?? 'visual';
  });
  const [hydratedId, setHydratedId] = useState<string | null>(null);

  const [graph, setGraph] = useState<FleetComposerGraph>(() =>
    createEmptyComposerGraph()
  );
  const [activeSignal, setActiveSignal] =
    useState<FleetComposerSignal>('metrics');
  const [selectedNode, setSelectedNode] = useState<FleetNodeRef | null>(null);

  const [rawYaml, setRawYaml] = useState('');
  const [rawDirty, setRawDirty] = useState(false);

  const [validatedFingerprint, setValidatedFingerprint] = useState<
    string | null
  >(null);
  const [validationResult, setValidationResult] = useState<
    FleetRawYamlValidationResult | undefined
  >(undefined);
  const [validatedComponents, setValidatedComponents] = useState<
    FleetComponentRef[]
  >([]);
  const [validatedEnvVars, setValidatedEnvVars] = useState<string[]>([]);
  const [validationDiagnostics, setValidationDiagnostics] = useState<string[]>(
    []
  );
  const [lastDryRunYaml, setLastDryRunYaml] = useState('');
  const [lastValidateMode, setLastValidateMode] = useState<
    'visual' | 'yaml' | null
  >(null);
  const [lastValidateSucceeded, setLastValidateSucceeded] = useState<
    boolean | null
  >(null);

  const [pendingModeSwitch, setPendingModeSwitch] =
    useState<ConfigBuilderMode | null>(null);
  const [yamlPreview, setYamlPreview] = useState<YamlPreviewState>({
    isOpen: false,
    yaml: '',
    isLoading: false,
    error: null,
  });
  const [deduplicatedNotice, setDeduplicatedNotice] =
    useState<DeduplicatedNotice | null>(null);
  const [jumpTarget, setJumpTarget] = useState<{
    line: number;
    nonce: number;
  } | null>(null);
  const [catalogNotice, setCatalogNotice] = useState<string | null>(null);

  const dryRunMutation = useDryRunFleetComposeMutation();
  const validateRawMutation = useValidateRawFleetYamlMutation();
  const createConfigMutation = useCreateFleetConfigurationMutation();
  const createRevisionMutation = useCreateFleetConfigurationRevisionMutation();

  // Hydrate initial state once during render when Edit or Clone source loads.
  if (loadedConfig && hydratedId !== loadedConfig.config_id) {
    setHydratedId(loadedConfig.config_id);
    setPlatform(loadedConfig.platform);
    setRawYaml(loadedConfig.latest_revision.raw_yaml);
    setRawDirty(false);
    setValidatedFingerprint(null);
    setValidationResult(undefined);
    setValidatedComponents([]);
    setValidatedEnvVars([]);
    setValidationDiagnostics([]);
    setLastValidateMode(null);
    setLastValidateSucceeded(null);

    if (isEdit) {
      setName(loadedConfig.name);
      setDescription(loadedConfig.description ?? '');
      setActiveMode('yaml');
    } else {
      setName(`${loadedConfig.name}-copy`);
      setDescription(loadedConfig.description ?? '');
      setChangeNote(`Cloned from ${loadedConfig.name}`);
      setActiveMode('yaml');
    }
  }

  // Clear ephemeral catalog toast notice after a short delay.
  useEffect(() => {
    if (!catalogNotice) {
      return;
    }
    const timer = window.setTimeout(() => setCatalogNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [catalogNotice]);

  const effectiveSaveMode: 'visual' | 'yaml' =
    activeMode === 'yaml' ? 'yaml' : 'visual';

  const serializedVisualYaml = useMemo(
    () => serializeComposerToYaml(graph),
    [graph]
  );

  const effectiveYaml =
    activeMode === 'yaml' ? rawYaml : serializedVisualYaml || lastDryRunYaml;

  const currentFingerprint = useMemo(() => {
    if (effectiveSaveMode === 'yaml') {
      return `yaml|${rawYaml}`;
    }
    return `visual|${JSON.stringify(sanitizeComposerGraphForApi(graph))}`;
  }, [effectiveSaveMode, graph, rawYaml]);

  const isValidated =
    validatedFingerprint !== null &&
    validatedFingerprint === currentFingerprint &&
    lastValidateSucceeded === true;

  const syntaxErrors = useMemo(
    () => (activeMode === 'yaml' ? inspectYamlSyntax(rawYaml) : []),
    [activeMode, rawYaml]
  );

  const secretFindings = useMemo(
    () => findYamlSecretFindings(effectiveYaml),
    [effectiveYaml]
  );

  const liveComponents = useMemo(() => {
    if (isValidated && validatedComponents.length > 0) {
      return validatedComponents;
    }
    if (activeMode === 'yaml') {
      return extractComponentRefsFromYaml(rawYaml);
    }
    return extractComponentRefsFromGraph(graph);
  }, [activeMode, graph, isValidated, rawYaml, validatedComponents]);

  const platformCheck = useMemo(
    () => checkPlatformCompatibility(liveComponents, platform, catalog),
    [catalog, liveComponents, platform]
  );

  const liveEnvVars = useMemo(() => {
    const merged = new Set<string>(validatedEnvVars);
    for (const v of extractReferencedEnvVars(effectiveYaml)) {
      merged.add(v);
    }
    return Array.from(merged).sort();
  }, [effectiveYaml, validatedEnvVars]);

  const isDirty = useMemo(() => {
    if (createConfigMutation.isSuccess || createRevisionMutation.isSuccess) {
      return false;
    }
    if (isEdit) {
      return (
        rawDirty ||
        changeNote.trim().length > 0 ||
        (activeMode === 'visual' && countGraphNodes(graph) > 0)
      );
    }
    return (
      name.trim().length > 0 ||
      rawYaml.trim().length > 0 ||
      countGraphNodes(graph) > 0
    );
  }, [
    activeMode,
    changeNote,
    createConfigMutation.isSuccess,
    createRevisionMutation.isSuccess,
    graph,
    isEdit,
    name,
    rawDirty,
    rawYaml,
  ]);

  useEffect(() => {
    if (!isDirty) {
      return;
    }
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const isValidating =
    dryRunMutation.isPending || validateRawMutation.isPending;
  const isSaving =
    createConfigMutation.isPending || createRevisionMutation.isPending;

  const canValidate = useMemo(() => {
    if (isValidating || isSaving) {
      return false;
    }
    if (activeMode === 'templates') {
      return false;
    }
    if (activeMode === 'yaml') {
      return syntaxErrors.length === 0 && rawYaml.trim().length > 0;
    }
    return isGraphDeployable(graph);
  }, [activeMode, graph, isSaving, isValidating, rawYaml, syntaxErrors.length]);

  const saveBlockerReason = useMemo(() => {
    if (activeMode === 'templates') {
      return 'Instantiate a template or switch to Visual Builder / Raw YAML first.';
    }
    if (!isEdit && name.trim().length === 0) {
      return 'Enter a configuration name before saving.';
    }
    if (!platformCheck.compatible) {
      const names = platformCheck.incompatible.map((i) => i.type).join(', ');
      return `Incompatible component(s) for ${platform}: ${names}.`;
    }
    if (syntaxErrors.length > 0) {
      return 'Fix YAML syntax errors before saving.';
    }
    if (!isValidated) {
      return 'Run Validate on the current draft before saving.';
    }
    return null;
  }, [
    activeMode,
    isEdit,
    isValidated,
    name,
    platform,
    platformCheck,
    syntaxErrors.length,
  ]);

  const canSave = saveBlockerReason === null && !isSaving && !isValidating;

  const handleAddComponent = useCallback(
    (component: FleetCatalogComponent) => {
      if (!isComponentCompatibleWithPlatform(component.platforms, platform)) {
        const supported = (component.platforms ?? []).join(', ');
        setCatalogNotice(
          `${component.type} requires ${supported} and cannot be added to a ${platform} config.`
        );
        return;
      }
      if (component.kind === 'extension' || component.kind === 'connector') {
        setCatalogNotice(
          `${component.type} (${component.kind}) is edited directly in Raw YAML mode.`
        );
        return;
      }
      if (component.kind === 'exporter') {
        const existingManaged = graph.exporters.find((node) =>
          isManagedEgressNode('exporter', node)
        );
        if (component.type === 'otlp_http' && existingManaged) {
          setSelectedNode({
            kind: 'exporter',
            key: getNodeKey(existingManaged),
          });
          setCatalogNotice('Selected managed otlp_http exporter.');
          return;
        }
        setCatalogNotice(
          'Managed otlp_http egress is auto-wired. Use Raw YAML for custom exporters.'
        );
        return;
      }

      const targetSignal = pickCompatibleSignal(component, activeSignal);
      const base = addGraphPipeline(graph, targetSignal);
      const result = addGraphNode(base, component, targetSignal);
      if (!result) {
        return;
      }

      const nextGraph = ensureManagedEgressInGraph(result.graph, targetSignal);
      setGraph(nextGraph);
      setActiveSignal(targetSignal);
      setSelectedNode(result.ref);
      setDeduplicatedNotice(null);

      if (targetSignal !== activeSignal) {
        setCatalogNotice(
          `Added ${component.type} to ${targetSignal.toUpperCase()} pipeline.`
        );
      }
    },
    [activeSignal, graph, platform]
  );

  const handleSelectSignal = useCallback((signal: FleetComposerSignal) => {
    setActiveSignal(signal);
  }, []);

  const handleEnsurePipeline = useCallback((signal: FleetComposerSignal) => {
    setGraph((current) =>
      ensureManagedEgressInGraph(addGraphPipeline(current, signal), signal)
    );
    setActiveSignal(signal);
  }, []);

  const handleRemovePipeline = useCallback((signal: FleetComposerSignal) => {
    setGraph((current) => removeGraphPipeline(current, signal));
    setSelectedNode(null);
  }, []);

  const handleConfigChange = useCallback(
    (ref: FleetNodeRef, nextConfig: Record<string, unknown>) => {
      setGraph((current) => {
        const existing = findGraphNode(current, ref);
        if (existing && isManagedEgressNode(ref.kind, existing)) {
          const guarded = { ...nextConfig };
          for (const key of MANAGED_EGRESS_LOCKED_FIELDS) {
            if (existing.config && key in existing.config) {
              guarded[key] = existing.config[key];
            } else {
              delete guarded[key];
            }
          }
          return updateGraphNodeConfig(current, ref, guarded);
        }
        return updateGraphNodeConfig(current, ref, nextConfig);
      });
    },
    []
  );

  const handleToggleWire = useCallback(
    (signal: FleetComposerSignal, ref: FleetNodeRef) => {
      setGraph((current) => {
        const existing = findGraphNode(current, ref);
        if (
          existing &&
          isManagedEgressNode(ref.kind, existing) &&
          getPipelineKeys(current, signal, ref.kind).includes(ref.key)
        ) {
          return current;
        }
        const withPipeline = addGraphPipeline(current, signal);
        return toggleNodeInPipeline(withPipeline, signal, ref);
      });
    },
    []
  );

  const handleMoveProcessor = useCallback(
    (signal: FleetComposerSignal, key: string, direction: 'up' | 'down') => {
      setGraph((current) =>
        moveProcessorInPipeline(current, signal, key, direction)
      );
    },
    []
  );

  const handleRemoveNode = useCallback((ref: FleetNodeRef) => {
    setGraph((current) => {
      const existing = findGraphNode(current, ref);
      if (existing && isManagedEgressNode(ref.kind, existing)) {
        return current;
      }
      return removeGraphNode(current, ref);
    });
    setSelectedNode((prev) =>
      prev && prev.kind === ref.kind && prev.key === ref.key ? null : prev
    );
  }, []);

  const handleTemplateInstantiated = useCallback(
    (result: FleetTemplateInstantiateResult) => {
      setGraph(result.draft_json);
      setRawYaml(result.raw_yaml_preview);
      setRawDirty(false);
      setLastDryRunYaml(result.raw_yaml_preview);
      setValidatedComponents(result.required_components ?? []);
      setValidatedEnvVars(result.referenced_env_vars ?? []);
      setValidationDiagnostics([]);
      setValidationResult(undefined);
      setValidatedFingerprint(null);
      setLastValidateSucceeded(null);
      setDeduplicatedNotice(null);
      setSelectedNode(null);
      const firstSignal = result.draft_json.pipelines?.[0]?.signal ?? 'metrics';
      setActiveSignal(firstSignal);
      setActiveMode('visual');
      dryRunMutation.reset();
      validateRawMutation.reset();
    },
    [dryRunMutation, validateRawMutation]
  );

  const applyOneWaySwitchToYaml = useCallback(async () => {
    const candidate = lastDryRunYaml || serializedVisualYaml;
    if (isGraphDeployable(graph)) {
      try {
        const compiled = await dryRunMutation.mutateAsync({
          composer_json: sanitizeComposerGraphForApi(graph),
        });
        setLastDryRunYaml(compiled.data.raw_yaml);
        setRawYaml(compiled.data.raw_yaml);
        setValidatedComponents(compiled.data.required_components);
        setValidatedEnvVars(compiled.data.referenced_env_vars ?? []);
        setValidationDiagnostics(compiled.data.diagnostics ?? []);
        setRawDirty(false);
        setActiveMode('yaml');
        return;
      } catch {
        // Fall through to local serialized YAML preview so user is never blocked.
      }
    }
    if (candidate) {
      setRawYaml(candidate);
    }
    setRawDirty(false);
    setActiveMode('yaml');
  }, [dryRunMutation, graph, lastDryRunYaml, serializedVisualYaml]);

  const handleRequestModeSwitch = useCallback(
    (target: ConfigBuilderMode) => {
      if (target === activeMode) {
        return;
      }
      if (activeMode === 'yaml' && target !== 'yaml') {
        if (isEdit || rawDirty) {
          setPendingModeSwitch(target);
          return;
        }
      }
      if (activeMode === 'visual' && target === 'yaml') {
        if (countGraphNodes(graph) > 0) {
          void applyOneWaySwitchToYaml();
          return;
        }
      }
      setActiveMode(target);
    },
    [activeMode, applyOneWaySwitchToYaml, graph, isEdit, rawDirty]
  );

  const handleConfirmModeSwitch = useCallback(() => {
    if (!pendingModeSwitch) {
      return;
    }
    setActiveMode(pendingModeSwitch);
    setPendingModeSwitch(null);
    setValidatedFingerprint(null);
    setLastValidateSucceeded(null);
  }, [pendingModeSwitch]);

  const handleOpenYamlPreview = useCallback(async () => {
    setYamlPreview({
      isOpen: true,
      yaml: serializedVisualYaml || lastDryRunYaml,
      isLoading: isGraphDeployable(graph),
      error: null,
    });
    if (!isGraphDeployable(graph)) {
      return;
    }
    try {
      const compiled = await dryRunMutation.mutateAsync({
        composer_json: sanitizeComposerGraphForApi(graph),
      });
      setLastDryRunYaml(compiled.data.raw_yaml);
      setValidatedComponents(compiled.data.required_components);
      setValidatedEnvVars(compiled.data.referenced_env_vars ?? []);
      setValidationDiagnostics(compiled.data.diagnostics ?? []);
      setYamlPreview({
        isOpen: true,
        yaml: compiled.data.raw_yaml,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      setYamlPreview({
        isOpen: true,
        yaml: serializedVisualYaml,
        isLoading: false,
        error: isApiError(error)
          ? error.message
          : 'Unable to compile YAML preview with backend.',
      });
    }
  }, [dryRunMutation, graph, lastDryRunYaml, serializedVisualYaml]);

  const handleContinueInRawYamlFromPreview = useCallback(() => {
    if (yamlPreview.yaml) {
      setRawYaml(yamlPreview.yaml);
      setRawDirty(false);
    }
    setYamlPreview((prev) => ({ ...prev, isOpen: false }));
    setActiveMode('yaml');
  }, [yamlPreview.yaml]);

  const handleRawYamlChange = useCallback((next: string) => {
    setRawYaml(next);
    setRawDirty(true);
    setDeduplicatedNotice(null);
  }, []);

  const handleApplySecretFix = useCallback((finding: FleetSecretFinding) => {
    setRawYaml((current) => replaceSecretFindingWithEnv(current, finding));
    setRawDirty(true);
  }, []);

  const handleJumpToLine = useCallback((line: number) => {
    setJumpTarget((prev) => ({ line, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleValidate = useCallback(() => {
    if (!canValidate) {
      return;
    }
    createConfigMutation.reset();
    createRevisionMutation.reset();
    setDeduplicatedNotice(null);

    if (activeMode === 'yaml') {
      const submittedYaml = rawYaml;
      const submittedFingerprint = `yaml|${submittedYaml}`;
      setLastValidateMode('yaml');
      validateRawMutation.mutate(
        { raw_yaml: submittedYaml },
        {
          onSuccess: ({ data }) => {
            setValidationResult(data);
            setValidatedComponents(data.required_components);
            setValidatedEnvVars(data.referenced_env_vars ?? []);
            setValidationDiagnostics(data.diagnostics ?? []);
            setLastValidateSucceeded(data.valid);
            setValidatedFingerprint(data.valid ? submittedFingerprint : null);
          },
          onError: () => {
            setLastValidateSucceeded(false);
            setValidatedFingerprint(null);
          },
        }
      );
      return;
    }

    const sanitized = sanitizeComposerGraphForApi(graph);
    const submittedFingerprint = `visual|${JSON.stringify(sanitized)}`;
    setLastValidateMode('visual');
    dryRunMutation.mutate(
      { composer_json: sanitized },
      {
        onSuccess: ({ data }) => {
          setLastDryRunYaml(data.raw_yaml);
          setValidationResult({
            valid: data.valid,
            required_components: data.required_components,
            referenced_env_vars: data.referenced_env_vars ?? [],
            diagnostics: data.diagnostics ?? [],
          });
          setValidatedComponents(data.required_components);
          setValidatedEnvVars(data.referenced_env_vars ?? []);
          setValidationDiagnostics(data.diagnostics ?? []);
          setLastValidateSucceeded(data.valid);
          setValidatedFingerprint(data.valid ? submittedFingerprint : null);
        },
        onError: () => {
          setLastValidateSucceeded(false);
          setValidatedFingerprint(null);
        },
      }
    );
  }, [
    activeMode,
    canValidate,
    createConfigMutation,
    createRevisionMutation,
    dryRunMutation,
    graph,
    rawYaml,
    validateRawMutation,
  ]);

  const handleSave = useCallback(() => {
    if (!canSave) {
      return;
    }
    setDeduplicatedNotice(null);
    const trimmedNote = changeNote.trim();
    const contentPayload =
      effectiveSaveMode === 'yaml'
        ? { raw_yaml: rawYaml }
        : { composer_json: sanitizeComposerGraphForApi(graph) };

    if (isEdit && configId) {
      createRevisionMutation.mutate(
        {
          configId,
          payload: {
            ...contentPayload,
            ...(trimmedNote ? { change_note: trimmedNote } : {}),
          },
        },
        {
          onSuccess: ({ data }) => {
            if (data.deduplicated) {
              setRawDirty(false);
              setDeduplicatedNotice({ version: data.version, configId });
              return;
            }
            router.push(FLEET_ROUTES.configurationDetail(configId));
          },
        }
      );
      return;
    }

    const trimmedDesc = description.trim();
    createConfigMutation.mutate(
      {
        name: name.trim(),
        platform,
        ...(trimmedDesc ? { description: trimmedDesc } : {}),
        ...(trimmedNote ? { change_note: trimmedNote } : {}),
        ...contentPayload,
      },
      {
        onSuccess: ({ data }) => {
          router.push(FLEET_ROUTES.configurationDetail(data.config_id));
        },
      }
    );
  }, [
    canSave,
    changeNote,
    configId,
    createConfigMutation,
    createRevisionMutation,
    description,
    effectiveSaveMode,
    graph,
    isEdit,
    name,
    platform,
    rawYaml,
    router,
  ]);

  const validationError =
    lastValidateMode === 'yaml'
      ? validateRawMutation.error
      : lastValidateMode === 'visual'
        ? dryRunMutation.error
        : null;
  const saveError = isEdit
    ? createRevisionMutation.error
    : createConfigMutation.error;

  const targetVersion = isEdit ? (loadedConfig?.latest_version ?? 1) + 1 : 1;

  const errorCount =
    syntaxErrors.length +
    platformCheck.incompatible.length +
    (lastValidateSucceeded === false
      ? Math.max(1, validationDiagnostics.length)
      : 0);

  return {
    lifecycle,
    isEdit,
    configId,
    targetVersion,
    loadedConfig,
    isLoadingInitial:
      (isEdit && editConfigQuery.isLoading) ||
      (Boolean(cloneFromConfigId) && !isEdit && cloneConfigQuery.isLoading),
    initialLoadError: isEdit
      ? editConfigQuery.error
      : cloneFromConfigId
        ? cloneConfigQuery.error
        : null,
    retryInitialLoad: () => {
      if (isEdit) {
        void editConfigQuery.refetch();
      } else if (cloneFromConfigId) {
        void cloneConfigQuery.refetch();
      }
    },
    catalogQuery,
    catalog,
    name,
    setName,
    description,
    setDescription,
    platform,
    setPlatform,
    changeNote,
    setChangeNote,
    activeMode,
    handleRequestModeSwitch,
    pendingModeSwitch,
    clearPendingModeSwitch: () => setPendingModeSwitch(null),
    handleConfirmModeSwitch,
    graph,
    activeSignal,
    selectedNode,
    setSelectedNode,
    handleSelectSignal,
    handleEnsurePipeline,
    handleRemovePipeline,
    handleAddComponent,
    handleConfigChange,
    handleToggleWire,
    handleMoveProcessor,
    handleRemoveNode,
    handleTemplateInstantiated,
    rawYaml,
    handleRawYamlChange,
    handleApplySecretFix,
    jumpTarget,
    handleJumpToLine,
    yamlPreview,
    closeYamlPreview: () =>
      setYamlPreview((prev) => ({ ...prev, isOpen: false })),
    handleOpenYamlPreview,
    handleContinueInRawYamlFromPreview,
    validationResult,
    validatedComponents,
    validationDiagnostics,
    validationError,
    lastValidateSucceeded,
    isValidated,
    isValidating,
    isSaving,
    canValidate,
    canSave,
    saveBlockerReason,
    saveError,
    deduplicatedNotice,
    dismissDeduplicatedNotice: () => setDeduplicatedNotice(null),
    syntaxErrors,
    secretFindings,
    liveComponents,
    platformCheck,
    liveEnvVars,
    errorCount,
    catalogNotice,
    handleValidate,
    handleSave,
  };
}

export type ConfigBuilderSession = ReturnType<typeof useConfigBuilderSession>;
