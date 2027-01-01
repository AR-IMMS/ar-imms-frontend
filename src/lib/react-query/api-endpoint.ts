export const IAM_API_ENDPOINTS = {
  NATIVE_LOGIN: '/api/v1/auth/login',
  NATIVE_REFRESH: '/api/v1/auth/refresh',
  NATIVE_LOGOUT: '/api/v1/auth/logout',
  SSO_PROVIDERS: '/api/v1/auth/sso/providers',
  SSO_OIDC_START: (providerId: string) =>
    `/api/v1/auth/sso/oidc/${encodeURIComponent(providerId)}/start`,
  SSO_OIDC_CALLBACK: (providerId: string) =>
    `/api/v1/auth/sso/oidc/${encodeURIComponent(providerId)}/callback`,
  CURRENT_PRINCIPAL: '/api/v1/auth/me',
  PRESENCE_HEARTBEAT: '/api/v1/auth/me/presence/heartbeat',
  PRESENCE_PREFERENCE: '/api/v1/auth/me/presence-preference',
  CHANGE_PASSWORD: '/api/v1/auth/change-password',
  ACCOUNT_SETUP: '/api/v1/auth/account-setup',
  USERS: '/api/v1/users',
  USER_BY_ID: (userId: string) => `/api/v1/users/${encodeURIComponent(userId)}`,
  USER_ROLE: (userId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/role`,
  USER_ADDITIONAL_PERMISSIONS: (userId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/additional-permissions`,
  USER_STATUS: (userId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/status`,
  USER_RESET_PASSWORD: (userId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/reset-password`,
  USER_SETUP_EMAIL_RESEND: (userId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/setup-email/resend`,
  USER_REVOKE_SESSIONS: (userId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/revoke-sessions`,
  ROLES: '/api/v1/iam/roles',
  PERMISSIONS: '/api/v1/iam/permissions',
} as const;

export const ASSET_ENDPOINTS = {
  ASSET_MODELS: '/api/v1/asset-topology/asset-models',
  ASSETS: '/api/v1/asset-topology/assets',
  ASSET_BY_ID: (assetId: string) =>
    `/api/v1/asset-topology/assets/${encodeURIComponent(assetId)}`,
  PURGE_ASSET: (assetId: string) =>
    `/api/v1/asset-topology/assets/${encodeURIComponent(assetId)}/purge`,
  RETIRE_ASSET: (assetId: string) =>
    `/api/v1/asset-topology/assets/${encodeURIComponent(assetId)}/retire`,
  UNRETIRE_ASSET: (assetId: string) =>
    `/api/v1/asset-topology/assets/${encodeURIComponent(assetId)}/unretire`,
  ASSET_MAINTENANCE_STATE: (assetId: string) =>
    `/api/v1/asset-topology/assets/${encodeURIComponent(assetId)}/maintenance-state`,
  ASSET_PLACEMENT: (assetId: string) =>
    `/api/v1/asset-topology/assets/${encodeURIComponent(assetId)}/placement`,
  ASSET_PLACEMENT_HISTORY: (assetId: string) =>
    `/api/v1/asset-topology/assets/${encodeURIComponent(assetId)}/placement-history`,
  RACKS: '/api/v1/asset-topology/racks',
  RACK_BY_ID: (rackId: string) =>
    `/api/v1/asset-topology/racks/${encodeURIComponent(rackId)}`,
  PURGE_RACK: (rackId: string) =>
    `/api/v1/asset-topology/racks/${encodeURIComponent(rackId)}/purge`,
  RETIRE_RACK: (rackId: string) =>
    `/api/v1/asset-topology/racks/${encodeURIComponent(rackId)}/retire`,
  UNRETIRE_RACK: (rackId: string) =>
    `/api/v1/asset-topology/racks/${encodeURIComponent(rackId)}/unretire`,
  RACK_LOCATION: (rackId: string) =>
    `/api/v1/asset-topology/racks/${encodeURIComponent(rackId)}/location`,
  RACK_LOCATIONS: (rackId: string) =>
    `/api/v1/asset-topology/racks/${encodeURIComponent(rackId)}/locations`,
  ASSET_QR: (assetId: string) =>
    `/api/v1/asset-topology/assets/${encodeURIComponent(assetId)}/qr`,
  RACK_QR: (rackId: string) =>
    `/api/v1/asset-topology/racks/${encodeURIComponent(rackId)}/qr`,
  QR_BY_VALUE: (value: string) =>
    `/api/v1/asset-topology/qr/${encodeURIComponent(value)}`,
  LABELS: (format: 'pdf' | 'svg') => `/api/v1/asset-topology/labels/${format}`,
} as const;

export const ASSET_TOPOLOGY_ENDPOINTS = {
  DEFAULT_DATA_CENTER: '/api/v1/asset-topology/data-centers/default',
  SITES_BY_DATA_CENTER: (dataCenterId: string) =>
    `/api/v1/asset-topology/data-centers/${encodeURIComponent(dataCenterId)}/sites`,
  SITE_BY_ID: (siteId: string) =>
    `/api/v1/asset-topology/sites/${encodeURIComponent(siteId)}`,
  PURGE_SITE: (siteId: string) =>
    `/api/v1/asset-topology/sites/${encodeURIComponent(siteId)}/purge`,
  ROOMS_BY_SITE: (siteId: string) =>
    `/api/v1/asset-topology/sites/${encodeURIComponent(siteId)}/rooms`,
  ROOM_BY_ID: (roomId: string) =>
    `/api/v1/asset-topology/rooms/${encodeURIComponent(roomId)}`,
  PURGE_ROOM: (roomId: string) =>
    `/api/v1/asset-topology/rooms/${encodeURIComponent(roomId)}/purge`,
  UNRETIRE_ROOM: (roomId: string) =>
    `/api/v1/asset-topology/rooms/${encodeURIComponent(roomId)}/unretire`,
  ROOM_MAP: (roomId: string) =>
    `/api/v1/asset-topology/rooms/${encodeURIComponent(roomId)}/map`,
  ROOM_RACKS: (roomId: string) =>
    `/api/v1/asset-topology/rooms/${encodeURIComponent(roomId)}/racks`,
} as const;

const ticketBase = '/api/v1/tickets';
const ticketPath = (id: number) => `${ticketBase}/${id}`;
export const TICKET_ENDPOINTS = {
  TICKETS: ticketBase,
  TICKET_BY_ID: ticketPath,
  STATUS: (id: number) => `${ticketPath(id)}/status`,
  RESPONSIBILITIES: (id: number) => `${ticketPath(id)}/responsibilities`,
  ARTICLES: (id: number) => `${ticketPath(id)}/articles`,
  LINKS: (id: number) => `${ticketPath(id)}/links`,
  CLOSE: (id: number) => `${ticketPath(id)}/close`,
  REOPEN: (id: number) => `${ticketPath(id)}/reopen`,
} as const;

export const INCIDENT_ENDPOINTS = {
  INCIDENTS: '/api/v1/incidents',
  STREAM: '/api/v1/incidents/stream',
  BULK_DISMISS: '/api/v1/incidents/bulk-dismiss',
  INCIDENT_BY_ID: (incidentId: string) =>
    `/api/v1/incidents/${encodeURIComponent(incidentId)}`,
  CONFIRM: (incidentId: string) =>
    `/api/v1/incidents/${encodeURIComponent(incidentId)}/confirm`,
  DISMISS: (incidentId: string) =>
    `/api/v1/incidents/${encodeURIComponent(incidentId)}/dismiss`,
  SEVERITY: (incidentId: string) =>
    `/api/v1/incidents/${encodeURIComponent(incidentId)}/severity`,
  INVESTIGATE: (incidentId: string) =>
    `/api/v1/incidents/${encodeURIComponent(incidentId)}/investigate`,
  FEEDBACK: (incidentId: string) =>
    `/api/v1/incidents/${encodeURIComponent(incidentId)}/feedback`,
  TICKET_DRAFT: (incidentId: string) =>
    `/api/v1/incidents/${encodeURIComponent(incidentId)}/ticket-draft`,
  RESOLVE: (incidentId: string) =>
    `/api/v1/incidents/${encodeURIComponent(incidentId)}/resolve`,
  CLOSE: (incidentId: string) =>
    `/api/v1/incidents/${encodeURIComponent(incidentId)}/close`,
} as const;

export const MONITORING_ALERT_ENDPOINTS = {
  ALERTS: '/api/v1/monitoring/alerts',
} as const;

export const AI_CHAT_ENDPOINTS = {
  CHAT: '/api/v1/ai/chat',
  SESSIONS: '/api/v1/ai/sessions',
  SESSION_STREAM: (sessionId: string) =>
    `/api/v1/ai/sessions/${encodeURIComponent(sessionId)}/stream`,
  RUN_BY_ID: (runId: string) => `/api/v1/ai/runs/${encodeURIComponent(runId)}`,
} as const;

export const SCHEDULING_ENDPOINTS = {
  WINDOWS: '/api/v1/scheduling/windows',
  PROPOSALS: '/api/v1/scheduling/proposals',
  REQUEST_PROPOSAL: '/api/v1/scheduling/proposals/request',
  PROPOSAL_BY_ID: (proposalId: string) =>
    `/api/v1/scheduling/proposals/${encodeURIComponent(proposalId)}`,
} as const;

export const MAINTENANCE_ENDPOINTS = {
  ACTIVITIES: '/api/v1/maintenance-activities',
  ACTIVITY_BY_ID: (activityId: string) =>
    `/api/v1/maintenance-activities/${encodeURIComponent(activityId)}`,
  START: (activityId: string) =>
    `/api/v1/maintenance-activities/${encodeURIComponent(activityId)}/start`,
  STEP: (activityId: string, stepId: string) =>
    `/api/v1/maintenance-activities/${encodeURIComponent(activityId)}/steps/${encodeURIComponent(stepId)}`,
  COMPLETE: (activityId: string) =>
    `/api/v1/maintenance-activities/${encodeURIComponent(activityId)}/complete`,
  ABORT: (activityId: string) =>
    `/api/v1/maintenance-activities/${encodeURIComponent(activityId)}/abort`,
  CANCEL: (activityId: string) =>
    `/api/v1/maintenance-activities/${encodeURIComponent(activityId)}/cancel`,
} as const;

export const ASSET_GRAPH_ENDPOINTS = {
  SNAPSHOT: '/api/v1/asset-graph',
  BLAST_RADIUS: (assetRef: string) =>
    `/api/v1/asset-graph/assets/${encodeURIComponent(assetRef)}/blast-radius`,
  RELATIONS: '/api/v1/asset-graph/relations',
  RELATION_BY_ID: (relationId: string) =>
    `/api/v1/asset-graph/relations/${encodeURIComponent(relationId)}`,
} as const;

export const FLEET_BOOTSTRAP_ENDPOINTS = {
  CA_FLEET: '/api/v1/fleet/bootstrap/ca/fleet.crt',
  CA_INGRESS: '/api/v1/fleet/bootstrap/ca/ingress.crt',
  INSTALL_PS1: '/api/v1/fleet/bootstrap/install.ps1',
  INSTALL_SH: '/api/v1/fleet/bootstrap/install.sh',
} as const;

export const FLEET_INVENTORY_ENDPOINTS = {
  INVITATIONS: '/api/v1/fleet/invitations',
  INVITATION_BY_ID: (invitationId: string) =>
    `/api/v1/fleet/invitations/${encodeURIComponent(invitationId)}`,
  AGENTS_SUMMARY: '/api/v1/fleet/agents/summary',
  AGENTS: '/api/v1/fleet/agents',
  AGENT_BY_ID: (agentId: string) =>
    `/api/v1/fleet/agents/${encodeURIComponent(agentId)}`,
  AGENT_RUNTIME: (agentId: string) =>
    `/api/v1/fleet/agents/${encodeURIComponent(agentId)}/runtime`,
  AGENT_COMPATIBILITY_CHECK: (agentId: string) =>
    `/api/v1/fleet/agents/${encodeURIComponent(agentId)}/compatibility-check`,
  ASSET_ASSOCIATIONS: '/api/v1/fleet/asset-associations',
  ASSET_ASSOCIATION_BY_ID: (associationId: string) =>
    `/api/v1/fleet/asset-associations/${encodeURIComponent(associationId)}`,
  UNLINK_ASSET_ASSOCIATION: (associationId: string) =>
    `/api/v1/fleet/asset-associations/${encodeURIComponent(associationId)}/unlink`,
  OPERATION_BY_ID: (operationId: string) =>
    `/api/v1/fleet/operations/${encodeURIComponent(operationId)}`,
} as const;

export const FLEET_CONFIG_ENDPOINTS = {
  CATALOG_COMPONENTS: '/api/v1/fleet/catalog/components',
  TEMPLATES: '/api/v1/fleet/templates',
  INSTANTIATE_TEMPLATE_BUNDLE: '/api/v1/fleet/templates/instantiate-bundle',
  INSTANTIATE_TEMPLATE: (templateId: string) =>
    `/api/v1/fleet/templates/${encodeURIComponent(templateId)}/instantiate`,
  COMPOSER_COMPILE: '/api/v1/fleet/composer/compile',
  CONFIGURATIONS: '/api/v1/fleet/configurations',
  CONFIGURATION_BY_ID: (configId: string) =>
    `/api/v1/fleet/configurations/${encodeURIComponent(configId)}`,
  CONFIGURATION_REVISIONS: (configId: string) =>
    `/api/v1/fleet/configurations/${encodeURIComponent(configId)}/revisions`,
  REVISIONS: '/api/v1/fleet/revisions',
  REVISION_BY_ID: (revisionId: string) =>
    `/api/v1/fleet/revisions/${encodeURIComponent(revisionId)}`,
  VALIDATE_REVISION: '/api/v1/fleet/revisions/validate',
  AGENT_ASSIGNMENT: (agentId: string) =>
    `/api/v1/fleet/agents/${encodeURIComponent(agentId)}/assignment`,
  AGENT_ASSIGNMENT_ROLLBACK: (agentId: string) =>
    `/api/v1/fleet/agents/${encodeURIComponent(agentId)}/assignment/rollback`,
  AGENT_ASSIGNMENT_MANUAL_LOCK: (agentId: string) =>
    `/api/v1/fleet/agents/${encodeURIComponent(agentId)}/assignment/manual-lock`,
  DEPLOYMENTS: '/api/v1/fleet/deployments',
  DEPLOYMENT_BY_ID: (deploymentId: string) =>
    `/api/v1/fleet/deployments/${encodeURIComponent(deploymentId)}`,
  DEPLOYMENT_TARGETS: (deploymentId: string) =>
    `/api/v1/fleet/deployments/${encodeURIComponent(deploymentId)}/targets`,
  DEPLOYMENT_RESUME: (deploymentId: string) =>
    `/api/v1/fleet/deployments/${encodeURIComponent(deploymentId)}/resume`,
  DEPLOYMENT_CANCEL: (deploymentId: string) =>
    `/api/v1/fleet/deployments/${encodeURIComponent(deploymentId)}/cancel`,
  DEPLOYMENT_TARGET_ROLLBACK: (deploymentId: string, agentId: string) =>
    `/api/v1/fleet/deployments/${encodeURIComponent(deploymentId)}/targets/${encodeURIComponent(agentId)}/rollback`,
  POLICIES: '/api/v1/fleet/policies',
  POLICY_BY_ID: (policyId: string) =>
    `/api/v1/fleet/policies/${encodeURIComponent(policyId)}`,
  AGENT_SNAPSHOTS: (agentId: string) =>
    `/api/v1/fleet/agents/${encodeURIComponent(agentId)}/snapshots`,
  PREVIEW: '/api/v1/fleet/preview',
  AGENT_DIAGNOSTICS: (agentId: string) =>
    `/api/v1/fleet/agents/${encodeURIComponent(agentId)}/diagnostics`,
  AGENT_RESTART: (agentId: string) =>
    `/api/v1/fleet/agents/${encodeURIComponent(agentId)}/restart`,
  AUDIT_EVENTS: '/api/v1/fleet/audit-events',
  AGENT_AUDIT_EVENTS: (agentId: string) =>
    `/api/v1/fleet/agents/${encodeURIComponent(agentId)}/audit-events`,
} as const;
