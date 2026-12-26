'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  useFleetTemplateListQuery,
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
  isVisualExporterAllowed,
  MANAGED_EGRESS_LOCKED_FIELDS,
} from '../../../lib/fleet-composer-egress';
import {
  addGraphNode,
  addGraphPipeline,
  countGraphNodes,
  createEmptyComposerGraph,
  findPipeline,
  getGraphNodes,
  getNodeKey,
  getPipelineId,
  getPipelineKeys,
  isGraphDeployable,
  moveProcessorInPipeline,
  removeGraphNode,
  removeGraphPipeline,
  toggleNodeInPipeline,
  updateGraphNodeConfig,
  type FleetNodeRef,
} from '../../../lib/fleet-composer-graph';
import {
  describePreservedRawBlocks,
  hasPreservedRawBlocks,
  parseYamlForComposerSync,
  serializeComposerToYaml,
  type FleetPreservedRawBlocks,
} from '../../../lib/fleet-composer-yaml-sync';
import {
  checkPlatformCompatibility,
  extractComponentRefsFromGraph,
  extractComponentRefsFromYaml,
  extractReferencedEnvVars,
  isComponentCompatibleWithPlatform,
  sanitizeComposerGraphForApi,
  type ConfigBuilderMode,
} from '../../../lib/fleet-config-builder-utils';
import { FLEET_TEMPLATES_PAGE_LIMIT } from '../../../lib/fleet-constants';
import {
  FLEET_STACK_MAX_SELECTION,
  matchesPlatformFilter,
} from '../../../lib/fleet-stack-builder-utils';
import { FLEET_ROUTES } from '../../../lib/fleet-ui-constants';
import {
  findYamlSecretFindings,
  inspectYamlSyntax,
  replaceSecretFindingWithEnv,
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
  const templatesQuery = useFleetTemplateListQuery({
    limit: FLEET_TEMPLATES_PAGE_LIMIT,
  });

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
  const [platform, setPlatformState] =
    useState<FleetConfigurationPlatform>('linux');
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
  const [preservedBlocks, setPreservedBlocks] =
    useState<FleetPreservedRawBlocks>({});
  const [activeSignal, setActiveSignal] =
    useState<FleetComposerSignal>('metrics');
  const [activePipelineId, setActivePipelineId] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<FleetNodeRef | null>(null);

  const [rawYaml, setRawYaml] = useState('');
  const [rawDirty, setRawDirty] = useState(false);
  const [yamlSyncError, setYamlSyncError] = useState<string | null>(null);

  // Lifted template bundle selection so switching tabs keeps choices & OS change prunes invalid ones.
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([]);
  const [templateParamsById, setTemplateParamsById] = useState<
    Record<string, Record<string, unknown>>
  >({});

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
  const [lastValidateMode, setLastValidateMode] = useState<
    'visual' | 'yaml' | null
  >(null);
  const [lastValidateSucceeded, setLastValidateSucceeded] = useState<
    boolean | null
  >(null);

  const [yamlPreview, setYamlPreview] = useState<YamlPreviewState>({
    isOpen: false,
    yaml: '',
    isLoading: false,
    error: null,
  });
  const previewRequestIdRef = useRef(0);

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

  // Hydrate BOTH rawYaml and visual graph immediately when Edit or Clone source loads.
  if (loadedConfig && hydratedId !== loadedConfig.config_id) {
    const initialYaml = loadedConfig.latest_revision.raw_yaml;
    const synced = parseYamlForComposerSync(initialYaml);

    setHydratedId(loadedConfig.config_id);
    setPlatformState(loadedConfig.platform);
    setRawYaml(initialYaml);
    setRawDirty(false);
    setValidatedFingerprint(null);
    setValidationResult(undefined);
    setValidatedComponents([]);
    setValidatedEnvVars([]);
    setValidationDiagnostics([]);
    setLastValidateMode(null);
    setLastValidateSucceeded(null);

    if (synced.ok) {
      setGraph(synced.data.graph);
      setPreservedBlocks(synced.data.preservedRawBlocks);
      setYamlSyncError(null);
      const firstPipeline = synced.data.graph.pipelines[0];
      if (firstPipeline) {
        setActiveSignal(firstPipeline.signal);
        setActivePipelineId(getPipelineId(firstPipeline));
      } else {
        setActivePipelineId(null);
      }
    } else {
      setGraph(createEmptyComposerGraph());
      setPreservedBlocks({});
      setYamlSyncError(synced.error);
      setActivePipelineId(null);
    }

    if (isEdit) {
      setName(loadedConfig.name);
      setDescription(loadedConfig.description ?? '');
      const openVisual =
        loadedConfig.latest_revision.source === 'COMPOSER' &&
        synced.ok &&
        !hasPreservedRawBlocks(synced.data.preservedRawBlocks);
      setActiveMode(openVisual ? 'visual' : 'yaml');
    } else {
      setName(`${loadedConfig.name}-copy`);
      setDescription(loadedConfig.description ?? '');
      setChangeNote(`Cloned from ${loadedConfig.name}`);
      setActiveMode(
        synced.ok && !hasPreservedRawBlocks(synced.data.preservedRawBlocks)
          ? 'visual'
          : 'yaml'
      );
    }
  }

  useEffect(() => {
    if (!catalogNotice) {
      return;
    }
    const timer = window.setTimeout(() => setCatalogNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [catalogNotice]);

  const preservedItems = useMemo(
    () => describePreservedRawBlocks(preservedBlocks),
    [preservedBlocks]
  );
  const hasPreserved = hasPreservedRawBlocks(preservedBlocks);

  const effectiveSaveMode: 'visual' | 'yaml' =
    activeMode === 'yaml' || hasPreserved ? 'yaml' : 'visual';

  const effectiveYaml = rawYaml;

  const currentFingerprint = useMemo(() => {
    if (effectiveSaveMode === 'yaml') {
      return `yaml|${platform}|${rawYaml}`;
    }
    return `visual|${platform}|${JSON.stringify(sanitizeComposerGraphForApi(graph))}`;
  }, [effectiveSaveMode, graph, platform, rawYaml]);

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
    if (activeMode === 'yaml' || hasPreserved) {
      return extractComponentRefsFromYaml(rawYaml);
    }
    return extractComponentRefsFromGraph(graph);
  }, [
    activeMode,
    graph,
    hasPreserved,
    isValidated,
    rawYaml,
    validatedComponents,
  ]);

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
      return rawDirty || changeNote.trim().length > 0;
    }
    return (
      name.trim().length > 0 ||
      rawYaml.trim().length > 0 ||
      countGraphNodes(graph) > 0
    );
  }, [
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

  const resetValidationState = useCallback(() => {
    setValidatedFingerprint(null);
    setValidationResult(undefined);
    setValidationDiagnostics([]);
    setLastValidateSucceeded(null);
    setDeduplicatedNotice(null);
  }, []);

  /** Single write path for every visual mutation — keeps `rawYaml` immediately in sync. */
  const commitVisualGraph = useCallback(
    (
      nextGraph: FleetComposerGraph,
      nextPreserved?: FleetPreservedRawBlocks
    ) => {
      const targetPreserved = nextPreserved ?? preservedBlocks;
      setGraph(nextGraph);
      if (nextPreserved) {
        setPreservedBlocks(nextPreserved);
      }
      setRawYaml(serializeComposerToYaml(nextGraph, targetPreserved));
      setRawDirty(true);
      setYamlSyncError(null);
      resetValidationState();
    },
    [preservedBlocks, resetValidationState]
  );

  const handlePlatformChange = useCallback(
    (nextPlatform: FleetConfigurationPlatform) => {
      setPlatformState(nextPlatform);
      resetValidationState();
      const templates = templatesQuery.data?.data ?? [];
      if (templates.length > 0) {
        const byId = new Map(templates.map((t) => [t.template_id, t]));
        setSelectedTemplateIds((prev) =>
          prev.filter((id) => {
            const tpl = byId.get(id);
            return !tpl || matchesPlatformFilter(tpl.platforms, nextPlatform);
          })
        );
      }
    },
    [resetValidationState, templatesQuery.data?.data]
  );

  const toggleTemplateSelection = useCallback((templateId: string) => {
    setSelectedTemplateIds((prev) => {
      if (prev.includes(templateId)) {
        return prev.filter((id) => id !== templateId);
      }
      if (prev.length >= FLEET_STACK_MAX_SELECTION) {
        return prev;
      }
      return [...prev, templateId];
    });
  }, []);

  const setTemplateParams = useCallback(
    (templateId: string, next: Record<string, unknown>) => {
      setTemplateParamsById((prev) => ({ ...prev, [templateId]: next }));
    },
    []
  );

  const clearTemplateSelection = useCallback(() => {
    setSelectedTemplateIds([]);
  }, []);

  const isValidating =
    dryRunMutation.isPending || validateRawMutation.isPending;
  const isSaving =
    createConfigMutation.isPending || createRevisionMutation.isPending;

  const canValidate = useMemo(() => {
    if (isValidating || isSaving || activeMode === 'templates') {
      return false;
    }
    if (effectiveSaveMode === 'yaml') {
      return syntaxErrors.length === 0 && rawYaml.trim().length > 0;
    }
    return isGraphDeployable(graph);
  }, [
    activeMode,
    effectiveSaveMode,
    graph,
    isSaving,
    isValidating,
    rawYaml,
    syntaxErrors.length,
  ]);

  const saveBlockerReason = useMemo(() => {
    if (activeMode === 'templates') {
      return 'Instantiate selected template(s) or switch to Visual Builder / Raw YAML.';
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
      if (
        component.kind === 'exporter' &&
        !isVisualExporterAllowed(component)
      ) {
        setCatalogNotice(
          `Use Raw YAML mode to configure ${component.type} exporter.`
        );
        return;
      }

      if (component.kind === 'exporter' && component.type === 'otlp_http') {
        const existingManaged = graph.exporters.find((node) =>
          isManagedEgressNode('exporter', node)
        );
        if (existingManaged) {
          setSelectedNode({
            kind: 'exporter',
            key: getNodeKey(existingManaged),
          });
          setCatalogNotice('Selected managed otlp_http exporter.');
          return;
        }
      }

      const targetSignal = pickCompatibleSignal(component, activeSignal);
      const currentTargetPipeline = findPipeline(
        graph,
        targetSignal,
        targetSignal === activeSignal ? activePipelineId : null
      );
      const targetPipelineId = currentTargetPipeline
        ? getPipelineId(currentTargetPipeline)
        : targetSignal;

      const base = currentTargetPipeline
        ? graph
        : addGraphPipeline(graph, targetSignal);
      const result = addGraphNode(
        base,
        component,
        targetSignal,
        targetPipelineId
      );
      if (!result) {
        return;
      }

      const nextGraph = ensureManagedEgressInGraph(
        result.graph,
        targetSignal,
        targetPipelineId
      );
      commitVisualGraph(nextGraph);
      setActiveSignal(targetSignal);
      setActivePipelineId(targetPipelineId);
      setSelectedNode(result.ref);

      if (targetSignal !== activeSignal) {
        setCatalogNotice(
          `Added ${component.type} to ${targetSignal.toUpperCase()} pipeline.`
        );
      }
    },
    [activePipelineId, activeSignal, commitVisualGraph, graph, platform]
  );

  const handleSelectSignal = useCallback(
    (signal: FleetComposerSignal) => {
      setActiveSignal(signal);
      const first = findPipeline(graph, signal, null);
      setActivePipelineId(first ? getPipelineId(first) : null);
    },
    [graph]
  );

  const handleSelectPipeline = useCallback((pipelineId: string) => {
    setActivePipelineId(pipelineId);
    const slash = pipelineId.indexOf('/');
    const sig = (
      slash === -1 ? pipelineId : pipelineId.slice(0, slash)
    ) as FleetComposerSignal;
    if (FLEET_COMPOSER_SIGNALS.includes(sig)) {
      setActiveSignal(sig);
    }
  }, []);

  const handleEnsurePipeline = useCallback(
    (signal: FleetComposerSignal) => {
      const next = ensureManagedEgressInGraph(
        addGraphPipeline(graph, signal),
        signal,
        signal
      );
      commitVisualGraph(next);
      setActiveSignal(signal);
      const created = findPipeline(next, signal, null);
      setActivePipelineId(created ? getPipelineId(created) : signal);
    },
    [commitVisualGraph, graph]
  );

  const handleRemovePipeline = useCallback(
    (signal: FleetComposerSignal, pipelineId?: string | null) => {
      const next = removeGraphPipeline(graph, signal, pipelineId);
      commitVisualGraph(next);
      setSelectedNode(null);
      const fallback = findPipeline(next, signal, null);
      setActivePipelineId(fallback ? getPipelineId(fallback) : null);
    },
    [commitVisualGraph, graph]
  );

  const handleConfigChange = useCallback(
    (ref: FleetNodeRef, nextConfig: Record<string, unknown>) => {
      const existing = findGraphNode(graph, ref);
      let nextGraph: FleetComposerGraph;
      if (existing && isManagedEgressNode(ref.kind, existing)) {
        const guarded = { ...nextConfig };
        for (const key of MANAGED_EGRESS_LOCKED_FIELDS) {
          if (existing.config && key in existing.config) {
            guarded[key] = existing.config[key];
          } else {
            delete guarded[key];
          }
        }
        nextGraph = updateGraphNodeConfig(graph, ref, guarded);
      } else {
        nextGraph = updateGraphNodeConfig(graph, ref, nextConfig);
      }
      commitVisualGraph(nextGraph);
    },
    [commitVisualGraph, graph]
  );

  const handleToggleWire = useCallback(
    (
      signal: FleetComposerSignal,
      ref: FleetNodeRef,
      pipelineId?: string | null
    ) => {
      const target = findPipeline(graph, signal, pipelineId);
      const targetId = target ? getPipelineId(target) : signal;
      const existing = findGraphNode(graph, ref);
      if (
        existing &&
        isManagedEgressNode(ref.kind, existing) &&
        getPipelineKeys(graph, signal, ref.kind, targetId).includes(ref.key)
      ) {
        return;
      }
      const withPipeline = target
        ? graph
        : ensureManagedEgressInGraph(
            addGraphPipeline(graph, signal),
            signal,
            signal
          );
      commitVisualGraph(
        toggleNodeInPipeline(withPipeline, signal, ref, targetId)
      );
    },
    [commitVisualGraph, graph]
  );

  const handleMoveProcessor = useCallback(
    (
      signal: FleetComposerSignal,
      key: string,
      direction: 'up' | 'down',
      pipelineId?: string | null
    ) => {
      commitVisualGraph(
        moveProcessorInPipeline(graph, signal, key, direction, pipelineId)
      );
    },
    [commitVisualGraph, graph]
  );

  const handleRemoveNode = useCallback(
    (ref: FleetNodeRef) => {
      const existing = findGraphNode(graph, ref);
      if (existing && isManagedEgressNode(ref.kind, existing)) {
        return;
      }
      commitVisualGraph(removeGraphNode(graph, ref));
      setSelectedNode((prev) =>
        prev && prev.kind === ref.kind && prev.key === ref.key ? null : prev
      );
    },
    [commitVisualGraph, graph]
  );

  const handleTemplateInstantiated = useCallback(
    (result: FleetTemplateInstantiateResult) => {
      const parsedPreview = parseYamlForComposerSync(result.raw_yaml_preview);
      const nextGraph = parsedPreview.ok
        ? parsedPreview.data.graph
        : result.draft_json;
      const nextPreserved = parsedPreview.ok
        ? parsedPreview.data.preservedRawBlocks
        : {};

      setGraph(nextGraph);
      setPreservedBlocks(nextPreserved);
      setRawYaml(result.raw_yaml_preview);
      setRawDirty(true);
      setYamlSyncError(null);
      setValidatedComponents(result.required_components ?? []);
      setValidatedEnvVars(result.referenced_env_vars ?? []);
      resetValidationState();
      setSelectedNode(null);

      const firstPipeline = nextGraph.pipelines[0];
      if (firstPipeline) {
        setActiveSignal(firstPipeline.signal);
        setActivePipelineId(getPipelineId(firstPipeline));
      } else {
        setActivePipelineId(null);
      }

      setActiveMode('visual');
      dryRunMutation.reset();
      validateRawMutation.reset();
    },
    [dryRunMutation, resetValidationState, validateRawMutation]
  );

  const handleRequestModeSwitch = useCallback(
    (target: ConfigBuilderMode) => {
      if (target === activeMode) {
        return;
      }
      setActiveMode(target);
    },
    [activeMode]
  );

  const handleOpenYamlPreview = useCallback(async () => {
    const requestId = ++previewRequestIdRef.current;
    const localPreview =
      rawYaml || serializeComposerToYaml(graph, preservedBlocks);

    setYamlPreview({
      isOpen: true,
      yaml: localPreview,
      isLoading: effectiveSaveMode === 'visual' && isGraphDeployable(graph),
      error: null,
    });

    if (effectiveSaveMode !== 'visual' || !isGraphDeployable(graph)) {
      return;
    }

    try {
      const compiled = await dryRunMutation.mutateAsync({
        composer_json: sanitizeComposerGraphForApi(graph),
      });
      if (previewRequestIdRef.current !== requestId) {
        return;
      }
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
      if (previewRequestIdRef.current !== requestId) {
        return;
      }
      setYamlPreview({
        isOpen: true,
        yaml: localPreview,
        isLoading: false,
        error: isApiError(error)
          ? error.message
          : 'Unable to compile YAML preview with backend.',
      });
    }
  }, [dryRunMutation, effectiveSaveMode, graph, preservedBlocks, rawYaml]);

  const closeYamlPreview = useCallback(() => {
    previewRequestIdRef.current += 1;
    setYamlPreview((prev) => ({ ...prev, isOpen: false, isLoading: false }));
  }, []);

  const handleContinueInRawYamlFromPreview = useCallback(() => {
    previewRequestIdRef.current += 1;
    setYamlPreview((prev) => ({ ...prev, isOpen: false, isLoading: false }));
    setActiveMode('yaml');
  }, []);

  /** Default 2-way sync: Raw YAML edits immediately parse into Visual without overwriting comments/formatting. */
  const handleRawYamlChange = useCallback(
    (nextYaml: string) => {
      setRawYaml(nextYaml);
      setRawDirty(true);
      resetValidationState();

      if (!nextYaml.trim()) {
        setGraph(createEmptyComposerGraph());
        setPreservedBlocks({});
        setYamlSyncError(null);
        setActivePipelineId(null);
        setSelectedNode(null);
        return;
      }

      const synced = parseYamlForComposerSync(nextYaml);
      if (synced.ok) {
        setGraph(synced.data.graph);
        setPreservedBlocks(synced.data.preservedRawBlocks);
        setYamlSyncError(null);
        const currentPipeline = findPipeline(
          synced.data.graph,
          activeSignal,
          activePipelineId
        );
        if (currentPipeline) {
          setActivePipelineId(getPipelineId(currentPipeline));
        } else if (synced.data.graph.pipelines[0]) {
          setActiveSignal(synced.data.graph.pipelines[0].signal);
          setActivePipelineId(getPipelineId(synced.data.graph.pipelines[0]));
        } else {
          setActivePipelineId(null);
        }
      } else {
        setYamlSyncError(synced.error);
      }
    },
    [activePipelineId, activeSignal, resetValidationState]
  );

  const handleApplySecretFix = useCallback(
    (finding: FleetSecretFinding) => {
      handleRawYamlChange(replaceSecretFindingWithEnv(rawYaml, finding));
    },
    [handleRawYamlChange, rawYaml]
  );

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

    if (effectiveSaveMode === 'yaml') {
      const submittedYaml = rawYaml;
      const submittedFingerprint = `yaml|${platform}|${submittedYaml}`;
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
    const submittedFingerprint = `visual|${platform}|${JSON.stringify(sanitized)}`;
    setLastValidateMode('visual');
    dryRunMutation.mutate(
      { composer_json: sanitized },
      {
        onSuccess: ({ data }) => {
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
    canValidate,
    createConfigMutation,
    createRevisionMutation,
    dryRunMutation,
    effectiveSaveMode,
    graph,
    platform,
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
    setPlatform: handlePlatformChange,
    changeNote,
    setChangeNote,
    activeMode,
    handleRequestModeSwitch,
    graph,
    preservedItems,
    yamlSyncError,
    activeSignal,
    activePipelineId,
    selectedNode,
    setSelectedNode,
    handleSelectSignal,
    handleSelectPipeline,
    handleEnsurePipeline,
    handleRemovePipeline,
    handleAddComponent,
    handleConfigChange,
    handleToggleWire,
    handleMoveProcessor,
    handleRemoveNode,
    selectedTemplateIds,
    templateParamsById,
    toggleTemplateSelection,
    setTemplateParams,
    clearTemplateSelection,
    handleTemplateInstantiated,
    rawYaml,
    handleRawYamlChange,
    handleApplySecretFix,
    jumpTarget,
    handleJumpToLine,
    yamlPreview,
    closeYamlPreview,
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
