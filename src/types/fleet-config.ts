import type { FleetCursorParams } from './fleet-inventory';

export type FleetComponentKind =
  'receiver' | 'processor' | 'exporter' | 'connector' | 'extension';

/** Component kinds the v1 Composer graph can compile (extensions & connectors are Raw YAML only). */
export type FleetComposerNodeKind = Exclude<
  FleetComponentKind,
  'extension' | 'connector'
>;
export type FleetComposerSignal = 'metrics' | 'logs' | 'traces';
export type FleetRevisionSource = 'RAW_YAML' | 'COMPOSER';
export type FleetRevisionStatus = 'VALIDATED';
export type FleetComposerSchemaVersion = 'v1';

export interface FleetComponentRef {
  kind: FleetComponentKind;
  type: string;
}

export interface FleetCatalogListParams {
  kind?: FleetComponentKind;
}

export type FleetJsonSchemaType =
  'string' | 'integer' | 'number' | 'boolean' | 'array' | 'object';

/** Strongly-typed subset of JSON Schema emitted by the Fleet catalog. */
export interface FleetJsonSchema {
  type?: FleetJsonSchemaType;
  enum?: Array<string | number>;
  properties?: Record<string, FleetJsonSchema>;
  required?: string[];
  items?: FleetJsonSchema;
  additionalProperties?: boolean | FleetJsonSchema;
  minimum?: number;
  maximum?: number;
  minLength?: number;
}

export type FleetPlatform = 'linux' | 'windows' | (string & {});

export type FleetTemplateStack =
  | 'redis'
  | 'postgresql'
  | 'mongodb'
  | 'docker'
  | 'host'
  | 'application'
  | (string & {});

export interface FleetCatalogComponent {
  kind: FleetComponentKind;
  type: string;
  display_name?: string;
  description?: string;
  supported_signals?: FleetComposerSignal[];
  platforms?: FleetPlatform[];
  supervisor_managed?: boolean;
  default_config?: Record<string, unknown>;
  json_schema: FleetJsonSchema;
}

export interface FleetCatalogComponentsResponse {
  catalog_version: string;
  items: FleetCatalogComponent[];
}

export interface FleetStarterTemplate {
  template_id: string;
  name: string;
  description?: string;
  stack?: FleetTemplateStack;
  signal?: FleetComposerSignal;
  platforms?: FleetPlatform[];
  params_schema?: FleetJsonSchema;
  required_components?: FleetComponentRef[];
}

export type FleetTemplateListParams = FleetCursorParams;

export interface FleetTemplateInstantiateRequest {
  params?: Record<string, unknown>;
  inherit_live?: boolean;
}

export interface FleetComposerNode {
  name?: string;
  type: string;
  config?: Record<string, unknown>;
}

export interface FleetComposerPipeline {
  signal: FleetComposerSignal;
  name?: string;
  receivers: string[];
  processors?: string[];
  exporters: string[];
}

export interface FleetComposerGraph {
  schema_version: FleetComposerSchemaVersion;
  extensions?: FleetComposerNode[];
  receivers: FleetComposerNode[];
  processors?: FleetComposerNode[];
  exporters: FleetComposerNode[];
  pipelines: FleetComposerPipeline[];
}

export interface FleetTemplateInstantiateResult {
  draft_json: FleetComposerGraph;
  raw_yaml_preview: string;
  required_components?: FleetComponentRef[];
  referenced_env_vars?: string[];
}

export interface FleetTemplateBundleItem {
  template_id: string;
  params?: Record<string, unknown>;
}

export interface FleetTemplateBundleInstantiateRequest {
  items: FleetTemplateBundleItem[];
  inherit_live?: boolean;
}

export interface FleetComposeRevisionRequest {
  composer_json: FleetComposerGraph;
  dry_run?: boolean;
  description?: string;
  two_way_sync?: boolean;
}

export interface FleetComposeDryRunResponse {
  valid: boolean;
  raw_yaml: string;
  required_components: FleetComponentRef[];
  referenced_env_vars?: string[];
  diagnostics?: string[];
}

export type FleetConfigurationPlatform = 'linux' | 'windows';

/** Returned by paginated `GET /api/v1/fleet/configurations`. */
export interface FleetConfigurationSummary {
  config_id: string;
  name: string;
  description: string | null;
  platform: FleetConfigurationPlatform;
  latest_version: number;
  latest_revision_id: string;
  latest_revision_sha256: string;
  latest_source: FleetRevisionSource;
  latest_required_components: FleetComponentRef[];
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface FleetConfigurationRevisionSummary {
  revision_id: string;
  config_id: string;
  version: number;
  sha256: string;
  required_components: FleetComponentRef[];
  source: FleetRevisionSource;
  status: FleetRevisionStatus;
  change_note: string | null;
  created_by: string;
  created_at: string;
}

export interface FleetConfigurationRevisionDetail extends FleetConfigurationRevisionSummary {
  raw_yaml: string;
  referenced_env_vars: string[];
  deduplicated?: boolean;
}

export interface FleetConfigurationDetail {
  config_id: string;
  name: string;
  description: string | null;
  platform: FleetConfigurationPlatform;
  latest_version: number;
  created_by: string;
  created_at: string;
  updated_at: string;
  latest_revision: FleetConfigurationRevisionDetail;
}

export interface FleetConfigurationListParams extends FleetCursorParams {
  platform?: FleetConfigurationPlatform;
  source?: FleetRevisionSource;
  search?: string;
}

export interface FleetCreateConfigurationRequest {
  name: string;
  description?: string;
  platform: FleetConfigurationPlatform;
  change_note?: string;
  raw_yaml?: string;
  composer_json?: FleetComposerGraph | string;
}

export interface FleetUpdateConfigurationRequest {
  name?: string;
  description?: string | null;
}

export interface FleetCreateConfigurationRevisionRequest {
  raw_yaml?: string;
  composer_json?: FleetComposerGraph | string;
  change_note?: string;
}

/** Returned by paginated `GET /api/v1/fleet/revisions` (omits `raw_yaml`). */
export interface FleetRevisionSummary {
  revision_id: string;
  config_id?: string | null;
  version?: number | null;
  name?: string | null;
  sha256: string;
  required_components: FleetComponentRef[];
  referenced_env_vars?: string[];
  source?: FleetRevisionSource;
  status: FleetRevisionStatus;
  description?: string | null;
  change_note?: string | null;
  created_by?: string;
  created_at?: string;
  deduplicated?: boolean;
}

export interface FleetRevision extends FleetRevisionSummary {
  raw_yaml: string;
  valid?: boolean;
  diagnostics?: string[];
}

export interface FleetCreateRawRevisionRequest {
  raw_yaml: string;
  description?: string;
}

export interface FleetRevisionListParams extends FleetCursorParams {
  source?: FleetRevisionSource;
}

export interface FleetValidateRawYamlRequest {
  raw_yaml: string;
}

export interface FleetRawYamlValidationResult {
  valid: boolean;
  required_components: FleetComponentRef[];
  referenced_env_vars?: string[];
  diagnostics: string[];
}

export * from './fleet-rollout';
