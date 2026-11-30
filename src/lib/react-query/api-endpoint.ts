export const IDENTITY_ENDPOINTS = {
  GET_ROLES: '/api/v1/iam/roles',
  CREATE_USERS: '/api/v1/users',
  GET_USERS: '/api/v1/users',
  GET_USER_BY_ID: (userId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}`,
  UPDATE_USER_STATUS: (userId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/status`,
  UPDATE_USER_ROLES: (userId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/role`,
  GET_TECHNICIANS: '/technicians',
} as const;

export const IAM_API_ENDPOINTS = {
  BROWSER_LOGIN: '/api/v1/auth/browser/login',
  BROWSER_REFRESH: '/api/v1/auth/browser/refresh',
  BROWSER_LOGOUT: '/api/v1/auth/browser/logout',
  CURRENT_PRINCIPAL: '/api/v1/auth/me',
  PRESENCE_HEARTBEAT: '/api/v1/auth/me/presence/heartbeat',
  PRESENCE_PREFERENCE: '/api/v1/auth/me/presence-preference',
  CHANGE_PASSWORD: '/api/v1/auth/change-password',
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
  USER_REVOKE_SESSIONS: (userId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/revoke-sessions`,
  ROLES: '/api/v1/iam/roles',
  PERMISSIONS: '/api/v1/iam/permissions',
} as const;

export const ASSET_ENDPOINTS = {
  TOPOLOGY_TREE: '/topology/tree',
  RACK_TOPOLOGY: (rackId: string) =>
    `/racks/${encodeURIComponent(rackId)}/topology`,
  ASSET_BY_CODE: (code: string) =>
    `/assets/by-code/${encodeURIComponent(code)}`,
  SEARCH_ASSETS: '/assets/search',
  NODE_CONTEXT: (nodeId: string) =>
    `/nodes/${encodeURIComponent(nodeId)}/context`,
  RESOLVE_MARKER: (markerCode: string) =>
    `/markers/resolve/${encodeURIComponent(markerCode)}`,

  // Admin Topology
  ADMIN_RACKS: '/admin/topology/racks',
  ADMIN_RACK_BY_ID: (rackId: string) =>
    `/admin/topology/racks/${encodeURIComponent(rackId)}`,
  ACTIVATE_RACK: (rackId: string) =>
    `/admin/topology/racks/${encodeURIComponent(rackId)}/activate`,
  RETIRE_RACK: (rackId: string) =>
    `/admin/topology/racks/${encodeURIComponent(rackId)}/retire`,
  // DRAIN_RACK: (rackId: string) =>
  //   `/admin/topology/racks/${encodeURIComponent(rackId)}/drain`,
  // CONFIRM_READY_RACK: (rackId: string) =>
  //   `/admin/topology/racks/${encodeURIComponent(rackId)}/confirm-ready`,

  // NORMALIZE_NODE: "/admin/topology/nodes/normalize",
  // DISCOVERED_NODES: "/admin/topology/discovered-nodes",
  // UNASSIGNED_NODES: "/admin/topology/nodes/unassigned",
  PENDING_ASSIGNMENT_NODES: '/admin/topology/nodes/pending-assignment',
  ADMIN_NODE_BY_ID: (nodeId: string) =>
    `/admin/topology/nodes/${encodeURIComponent(nodeId)}`,
  ASSIGN_RACK: (nodeId: string) =>
    `/admin/topology/nodes/${encodeURIComponent(nodeId)}/assign`,
  ACTIVATE_NODE: (nodeId: string) =>
    `/admin/topology/nodes/${encodeURIComponent(nodeId)}/activate`,
  RETIRE_NODE: (nodeId: string) =>
    `/admin/topology/nodes/${encodeURIComponent(nodeId)}/retire`,
  // DRAIN_NODE: (nodeId: string) =>
  //   `/admin/topology/nodes/${encodeURIComponent(nodeId)}/drain`,

  // Admin Markers
  ADMIN_MARKERS: '/admin/markers',
  // ADMIN_MARKER_BY_ID: (markerId: string) =>
  //   `/admin/markers/${encodeURIComponent(markerId)}`,
  // GENERATE_MARKER: (markerId: string) =>
  //   `/admin/markers/${encodeURIComponent(markerId)}/generate`,
  // PRINT_MARKER: (markerId: string) =>
  //   `/admin/markers/${encodeURIComponent(markerId)}/print`,
  // MOUNT_MARKER: (markerId: string) =>
  //   `/admin/markers/${encodeURIComponent(markerId)}/mount`,
  // VALIDATE_MARKER: (markerId: string) =>
  //   `/admin/markers/${encodeURIComponent(markerId)}/validate`,
  // ACTIVATE_MARKER: (markerId: string) =>
  //   `/admin/markers/${encodeURIComponent(markerId)}/activate`,
  // REMAP_MARKER: (markerId: string) =>
  //   `/admin/markers/${encodeURIComponent(markerId)}/remap`,
  // RETIRE_MARKER: (markerId: string) =>
  //   `/admin/markers/${encodeURIComponent(markerId)}/retire`,
} as const;

export const MONITORING_ENDPOINTS = {
  RACKS_OVERVIEW: (rackId: string) =>
    `/monitoring/racks/${encodeURIComponent(rackId)}/overview`,
  NODE_OVERVIEW: (nodeCode: string) =>
    `/monitoring/nodes/${encodeURIComponent(nodeCode)}/overview`,
  NODE_METRICS: (nodeCode: string) =>
    `/monitoring/nodes/${encodeURIComponent(nodeCode)}/metrics`,
  NODE_METRICS_LIVE: (nodeCode: string) =>
    `/monitoring/nodes/${encodeURIComponent(nodeCode)}/metrics/live`,
} as const;

export const TICKET_ENDPOINTS = {
  TICKETS: '/tickets',
  MY_TICKETS: '/tickets/me',
  EVENTS: '/tickets/events',
  TICKET_BY_ID: (ticketId: string) =>
    `/tickets/${encodeURIComponent(ticketId)}`,
  STATUS: (ticketId: string) =>
    `/tickets/${encodeURIComponent(ticketId)}/status`,
  ASSIGNMENT: (ticketId: string) =>
    `/tickets/${encodeURIComponent(ticketId)}/assignment`,
  CLOSE: (ticketId: string) => `/tickets/${encodeURIComponent(ticketId)}/close`,
  COMMENTS: (ticketId: string) =>
    `/tickets/${encodeURIComponent(ticketId)}/comments`,
  EVIDENCE: (ticketId: string) =>
    `/tickets/${encodeURIComponent(ticketId)}/evidence`,
  EVIDENCE_UPLOAD_URL: (ticketId: string) =>
    `/tickets/${encodeURIComponent(ticketId)}/evidence/upload-url`,
} as const;

export const INCIDENT_ENDPOINTS = {
  INCIDENTS: '/incidents',
  INCIDENT_BY_ID: (incidentId: string) =>
    `/incidents/${encodeURIComponent(incidentId)}`,
} as const;
