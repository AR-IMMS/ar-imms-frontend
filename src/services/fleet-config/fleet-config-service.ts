import { fleetGetCursorList, fleetRequestSingle } from '@/lib/http/fleet-http';
import { FLEET_CONFIG_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import buildQueryString from '@/lib/utils/buildQueryString';
import type {
  FleetCatalogComponentsResponse,
  FleetCatalogListParams,
  FleetComposeDryRunResponse,
  FleetComposeRevisionRequest,
  FleetConfigurationDetail,
  FleetConfigurationListParams,
  FleetConfigurationRevisionDetail,
  FleetConfigurationRevisionSummary,
  FleetConfigurationSummary,
  FleetCreateConfigurationRequest,
  FleetCreateConfigurationRevisionRequest,
  FleetCreateRawRevisionRequest,
  FleetRawYamlValidationResult,
  FleetRevision,
  FleetRevisionListParams,
  FleetRevisionSummary,
  FleetStarterTemplate,
  FleetTemplateBundleInstantiateRequest,
  FleetTemplateInstantiateRequest,
  FleetTemplateInstantiateResult,
  FleetTemplateListParams,
  FleetUpdateConfigurationRequest,
  FleetValidateRawYamlRequest,
} from '@/types/fleet-config';
import type {
  FleetCursorListResponse,
  FleetCursorParams,
  FleetSingleResponse,
} from '@/types/fleet-inventory';
import { fleetOpsService } from './fleet-ops-service';
import { fleetRolloutService } from './fleet-rollout-service';

export const fleetConfigService = {
  listCatalogComponents: (
    params: FleetCatalogListParams = {}
  ): Promise<FleetSingleResponse<FleetCatalogComponentsResponse>> =>
    fleetRequestSingle<FleetCatalogComponentsResponse>(
      `${FLEET_CONFIG_ENDPOINTS.CATALOG_COMPONENTS}${buildQueryString(params)}`,
      { method: 'GET' }
    ),

  listTemplates: (
    params: FleetTemplateListParams = {}
  ): Promise<FleetCursorListResponse<FleetStarterTemplate>> =>
    fleetGetCursorList<FleetStarterTemplate>(
      `${FLEET_CONFIG_ENDPOINTS.TEMPLATES}${buildQueryString(params)}`
    ),

  instantiateTemplate: (
    templateId: string,
    payload: FleetTemplateInstantiateRequest = {}
  ): Promise<FleetSingleResponse<FleetTemplateInstantiateResult>> =>
    fleetRequestSingle<FleetTemplateInstantiateResult>(
      FLEET_CONFIG_ENDPOINTS.INSTANTIATE_TEMPLATE(templateId),
      {
        method: 'POST',
        json: payload,
      }
    ),

  instantiateTemplateBundle: (
    payload: FleetTemplateBundleInstantiateRequest
  ): Promise<FleetSingleResponse<FleetTemplateInstantiateResult>> =>
    fleetRequestSingle<FleetTemplateInstantiateResult>(
      FLEET_CONFIG_ENDPOINTS.INSTANTIATE_TEMPLATE_BUNDLE,
      {
        method: 'POST',
        json: payload,
      }
    ),

  dryRunCompose: (
    payload: Omit<FleetComposeRevisionRequest, 'dry_run'>
  ): Promise<FleetSingleResponse<FleetComposeDryRunResponse>> =>
    fleetRequestSingle<FleetComposeDryRunResponse>(
      FLEET_CONFIG_ENDPOINTS.COMPOSER_COMPILE,
      {
        method: 'POST',
        json: { ...payload, dry_run: true },
      }
    ),

  compileRevision: (
    payload: Omit<FleetComposeRevisionRequest, 'dry_run'>
  ): Promise<FleetSingleResponse<FleetRevision>> =>
    fleetRequestSingle<FleetRevision>(FLEET_CONFIG_ENDPOINTS.COMPOSER_COMPILE, {
      method: 'POST',
      json: { ...payload, dry_run: false },
    }),

  createRawRevision: (
    payload: FleetCreateRawRevisionRequest
  ): Promise<FleetSingleResponse<FleetRevision>> =>
    fleetRequestSingle<FleetRevision>(FLEET_CONFIG_ENDPOINTS.REVISIONS, {
      method: 'POST',
      json: payload,
    }),

  listConfigurations: (
    params: FleetConfigurationListParams = {}
  ): Promise<FleetCursorListResponse<FleetConfigurationSummary>> =>
    fleetGetCursorList<FleetConfigurationSummary>(
      `${FLEET_CONFIG_ENDPOINTS.CONFIGURATIONS}${buildQueryString(params)}`
    ),

  createConfiguration: (
    payload: FleetCreateConfigurationRequest
  ): Promise<FleetSingleResponse<FleetConfigurationDetail>> =>
    fleetRequestSingle<FleetConfigurationDetail>(
      FLEET_CONFIG_ENDPOINTS.CONFIGURATIONS,
      {
        method: 'POST',
        json: payload,
      }
    ),

  getConfiguration: (
    configId: string
  ): Promise<FleetSingleResponse<FleetConfigurationDetail>> =>
    fleetRequestSingle<FleetConfigurationDetail>(
      FLEET_CONFIG_ENDPOINTS.CONFIGURATION_BY_ID(configId),
      { method: 'GET' }
    ),

  updateConfiguration: (
    configId: string,
    payload: FleetUpdateConfigurationRequest
  ): Promise<FleetSingleResponse<FleetConfigurationSummary>> =>
    fleetRequestSingle<FleetConfigurationSummary>(
      FLEET_CONFIG_ENDPOINTS.CONFIGURATION_BY_ID(configId),
      {
        method: 'PATCH',
        json: payload,
      }
    ),

  listConfigurationRevisions: (
    configId: string,
    params: FleetCursorParams = {}
  ): Promise<FleetCursorListResponse<FleetConfigurationRevisionSummary>> =>
    fleetGetCursorList<FleetConfigurationRevisionSummary>(
      `${FLEET_CONFIG_ENDPOINTS.CONFIGURATION_REVISIONS(configId)}${buildQueryString(params)}`
    ),

  createConfigurationRevision: (
    configId: string,
    payload: FleetCreateConfigurationRevisionRequest
  ): Promise<FleetSingleResponse<FleetConfigurationRevisionDetail>> =>
    fleetRequestSingle<FleetConfigurationRevisionDetail>(
      FLEET_CONFIG_ENDPOINTS.CONFIGURATION_REVISIONS(configId),
      {
        method: 'POST',
        json: payload,
      }
    ),

  listRevisions: (
    params: FleetRevisionListParams = {}
  ): Promise<FleetCursorListResponse<FleetRevisionSummary>> =>
    fleetGetCursorList<FleetRevisionSummary>(
      `${FLEET_CONFIG_ENDPOINTS.REVISIONS}${buildQueryString(params)}`
    ),

  getRevision: (
    revisionId: string
  ): Promise<FleetSingleResponse<FleetRevision>> =>
    fleetRequestSingle<FleetRevision>(
      FLEET_CONFIG_ENDPOINTS.REVISION_BY_ID(revisionId),
      { method: 'GET' }
    ),

  validateRawYaml: (
    payload: FleetValidateRawYamlRequest
  ): Promise<FleetSingleResponse<FleetRawYamlValidationResult>> =>
    fleetRequestSingle<FleetRawYamlValidationResult>(
      FLEET_CONFIG_ENDPOINTS.VALIDATE_REVISION,
      {
        method: 'POST',
        json: payload,
      }
    ),

  ...fleetRolloutService,
  ...fleetOpsService,
};
