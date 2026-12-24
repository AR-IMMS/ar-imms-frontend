import { useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { fleetConfigService } from '@/services/fleet-config/fleet-config-service';
import type {
  FleetComposeRevisionRequest,
  FleetCreateConfigurationRequest,
  FleetCreateConfigurationRevisionRequest,
  FleetCreateRawRevisionRequest,
  FleetTemplateBundleInstantiateRequest,
  FleetTemplateInstantiateRequest,
  FleetUpdateConfigurationRequest,
  FleetValidateRawYamlRequest,
} from '@/types/fleet-config';

export * from './use-fleet-rollout-mutations';
export * from './use-fleet-ops-mutations';

export function useInstantiateFleetTemplateMutation() {
  return useMutation({
    mutationFn: ({
      templateId,
      payload,
    }: {
      templateId: string;
      payload?: FleetTemplateInstantiateRequest;
    }) => fleetConfigService.instantiateTemplate(templateId, payload),
  });
}

export function useInstantiateFleetTemplateBundleMutation() {
  return useMutation({
    mutationFn: (payload: FleetTemplateBundleInstantiateRequest) =>
      fleetConfigService.instantiateTemplateBundle(payload),
  });
}

export function useDryRunFleetComposeMutation() {
  return useMutation({
    mutationFn: (payload: Omit<FleetComposeRevisionRequest, 'dry_run'>) =>
      fleetConfigService.dryRunCompose(payload),
  });
}

export function useCompileFleetRevisionMutation() {
  return useMutation({
    mutationFn: (payload: Omit<FleetComposeRevisionRequest, 'dry_run'>) =>
      fleetConfigService.compileRevision(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.configurations.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.revisions.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
  });
}

export function useCreateRawFleetRevisionMutation() {
  return useMutation({
    mutationFn: (payload: FleetCreateRawRevisionRequest) =>
      fleetConfigService.createRawRevision(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.configurations.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.revisions.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
  });
}

export function useCreateFleetConfigurationMutation() {
  return useMutation({
    mutationFn: (payload: FleetCreateConfigurationRequest) =>
      fleetConfigService.createConfiguration(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.configurations.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.revisions.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
  });
}

export function useUpdateFleetConfigurationMutation() {
  return useMutation({
    mutationFn: ({
      configId,
      payload,
    }: {
      configId: string;
      payload: FleetUpdateConfigurationRequest;
    }) => fleetConfigService.updateConfiguration(configId, payload),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.configurations.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.configurations.detail(vars.configId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
  });
}

export function useCreateFleetConfigurationRevisionMutation() {
  return useMutation({
    mutationFn: ({
      configId,
      payload,
    }: {
      configId: string;
      payload: FleetCreateConfigurationRevisionRequest;
    }) => fleetConfigService.createConfigurationRevision(configId, payload),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.configurations.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.configurations.detail(vars.configId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.revisions.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
  });
}

export function useValidateRawFleetYamlMutation() {
  return useMutation({
    mutationFn: (payload: FleetValidateRawYamlRequest) =>
      fleetConfigService.validateRawYaml(payload),
  });
}
