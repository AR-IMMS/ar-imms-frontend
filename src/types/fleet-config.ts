import type { FleetCursorParams } from './fleet-inventory';

export type FleetComponentKind = 'receiver' | 'processor' | 'exporter';
export type FleetComposerSignal = 'metrics' | 'logs' | 'traces';
export type FleetRevisionSource = 'RAW_YAML' | 'COMPOSER';
export type FleetRevisionStatus = 'VALIDATED';
export type FleetComposerSchemaVersion = 'v1';

export interface FleetCatalogListParams {
  kind?: FleetComponentKind;
}

export interface FleetCatalogComponent {
  kind: FleetComponentKind;
  type: string;
  display_name?: string;
  description?: string;
  supported_signals?: FleetComposerSignal[];
  supervisor_managed?: boolean;
  default_config?: Record<string, unknown>;
  json_schema: Record<string, unknown>;
}

export interface FleetCatalogComponentsResponse {
  catalog_version: string;
  items: FleetCatalogComponent[];
}

export interface FleetStarterTemplate extends Record<string, unknown> {
  template_id?: string;
  id?: string;
  name?: string;
  description?: string;
}

export type FleetTemplateListParams = FleetCursorParams;

export interface FleetTemplateInstantiateRequest {
  params?: Record<string, unknown>;
}

export interface FleetComposerNode {
  id?: string;
  type: string;
  config?: Record<string, unknown>;
}

export interface FleetComposerPipeline {
  signal: FleetComposerSignal;
  receivers: string[];
  processors?: string[];
  exporters: string[];
}

export interface FleetComposerGraph {
  schema_version: FleetComposerSchemaVersion;
  receivers: FleetComposerNode[];
  processors?: FleetComposerNode[];
  exporters: FleetComposerNode[];
  pipelines: FleetComposerPipeline[];
}

export interface FleetTemplateInstantiateResult {
  draft_json: FleetComposerGraph;
  raw_yaml_preview: string;
}

export interface FleetComposeRevisionRequest {
  composer_json: FleetComposerGraph;
  dry_run?: boolean;
  description?: string;
}

export interface FleetComposeDryRunResponse {
  valid: boolean;
  raw_yaml: string;
  required_components: string[];
}

export interface FleetRevision {
  revision_id: string;
  sha256: string;
  raw_yaml: string;
  required_components: string[];
  source?: FleetRevisionSource;
  status: FleetRevisionStatus;
  created_by?: string;
  created_at?: string;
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
  required_components: string[];
  diagnostics: string[];
}

export * from './fleet-rollout';
