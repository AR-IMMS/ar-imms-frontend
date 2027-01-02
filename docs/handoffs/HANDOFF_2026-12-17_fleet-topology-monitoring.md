# Session Handoff — Fleet Management, Topology Search, Auth & Grafana Monitoring

- **Date:** 2026-12-17
- **Branch:** `feat/iam-contract-alignment`
- **Repo HEAD:** `14076a3` *(all changes from this session are already committed/merged; working tree only shows `M docs/shared` at `047a7b3`)*
- **Status:** Complete & verified across Fleet Management Phases 4–6 + UX polish, API Topology Search & Unified Monitoring Rail, Permission-Based Auth/Notifications, and Grafana-Embedded Infrastructure Monitoring.

---

### 1. Current Objective & Scope
- **Mục tiêu cốt lõi đã hoàn thành trong session:**
  1. **Fleet Management Phases 4–6 & UX Polish:** Hoàn thiện `/fleet/deployments` (Bulk Deployments), `/fleet/policies` (Fleet Policies), `/fleet/audit` (Audit Log), tab `Diagnostics & Activity` trong `AgentDetailPanel`, sửa deep-link `/fleet` giữ `AgentDetailPanel` mở, đổi Revision `Deploy` sang modal Bulk Deploy, thiết kế lại Target Agents rows, và đổi Fleet Policies sang full-width table + 45% drawer (gỡ nút Refresh).
  2. **API Topology Search & Unified Monitoring Rail:** Bổ sung tìm kiếm Node qua API (`GET /api/v1/asset-topology/assets?search=...`) + tìm kiếm Archived/Unplaced Rack/Room trong `/assets`, đồng thời thống nhất `MonitoringHierarchicalTree` với docked rail chuẩn Blueprint CAD trên `/monitoring`.
  3. **Permission-Based Auth & Notifications:** Chuyển `ProtectedRoute`, redirects và `TicketNotificationCenter` sang check theo `effective_permissions` + `status === 'ACTIVE'` (kèm rule tạm chặn `IT_ADMIN` vào `/tickets/*` -> `/403`).
  4. **Grafana-Embedded Infrastructure Monitoring:** Trích xuất toàn bộ 44 panels từ 4 Grafana v13.1.0 dashboards (`https://msi.tailfd1840.ts.net`), lưu catalog vào `docs/local/monitoring/grafana-embed-catalog.md`, thay thế hoàn toàn hệ thống Socket.IO / ECharts cũ trên `/monitoring`, `/monitoring/[rackId]`, `/monitoring/[rackId]/[nodeId]` bằng UI Grafana embedded chuẩn `DESIGN.md`, và xóa 21 file monitoring legacy.
- **Điểm dừng hiện tại:**
  - Tất cả hạng mục được yêu cầu trong session đã hoàn thành, verify và có mặt trên `feat/iam-contract-alignment` (`14076a3`).
  - Commit `f233b34` trên branch này cũng vừa merge song song phân hệ Incident Response & Maintenance workspaces (nằm ngoài phạm vi chỉnh sửa do session này trực tiếp tạo ra).
  - Bước tiếp theo khi BE cung cấp contract map node/agent sang Grafana `host`: truyền `beTelemetryHost` / `beVariables` vào `resolveMonitoringBinding(...)` tại `src/features/web-dashboard/monitoring/lib/monitoring-target-resolver.ts`.

---

### 2. Completed Work & Modified Files

#### A. Fleet Management (Phases 4–6, Diagnostics & UX Adjustments)
- **Deployments (`/fleet/deployments`):**
  - `src/app/(private)/(web-dashboard)/(management)/fleet/deployments/page.tsx` — Route Bulk Deployments.
  - `src/features/web-dashboard/fleet-management/components/deployments/{deployment-list-view.tsx,deployment-filters.tsx,deployment-table.tsx,deployment-progress-bar.tsx,deployment-detail-panel.tsx,deployment-progress-section.tsx,deployment-metadata-section.tsx,deployment-targets-section.tsx}` — List, filters, 45% drawer, live `IN_PROGRESS` polling, target rollback (`Idempotency-Key`), `Re-deploy Failed`, compact Target Agents rows khi null fields.
  - `src/features/web-dashboard/fleet-management/components/deployments/{new-deployment-wizard-modal.tsx,deployment-step-revision.tsx,deployment-step-targets.tsx,deployment-target-picker-table.tsx,deployment-step-preflight.tsx,deployment-preflight-row.tsx,deployment-step-confirm.tsx}` & `hooks/{use-deployment-list.ts,use-deployment-wizard.ts,use-deployment-preflight.ts}` — 4-step Bulk Deployment Wizard + preflight check.
  - `src/features/web-dashboard/fleet-management/components/configurations/revision-detail-panel.tsx` — Đổi `Deploy to Agent` thành mở `NewDeploymentWizardModal` tại Step 2 với `initialRevisionId` (đã xóa `revision-deploy-modal.tsx` và `revision-agent-picker.tsx`).
- **Policies (`/fleet/policies`) & Audit (`/fleet/audit`):**
  - `src/app/(private)/(web-dashboard)/(management)/fleet/{policies,audit}/page.tsx` — Routes Fleet Policies & Audit Log (`<Suspense>` cho `useSearchParams`).
  - `src/features/web-dashboard/fleet-management/components/policies/{policy-workspace-view.tsx,policy-workspace-filters.tsx,policy-rules-table.tsx,policy-inspector-panel.tsx,policy-inspector-rule-section.tsx,policy-inspector-agents.tsx,policy-form-modal.tsx,policy-selector-builder.tsx,policy-revision-picker.tsx,policy-preview-pane.tsx}` — Full-width table + 45% slide-over drawer (không nút Refresh), inline `<Switch />`, manual override lock release.
  - `src/features/web-dashboard/fleet-management/components/audit/{fleet-audit-view.tsx,fleet-audit-filters.tsx,fleet-audit-table.tsx,fleet-audit-time-menu.tsx,audit-detail-drawer.tsx}` — 6 BE filters, `INVALID_AUDIT_CURSOR` recovery, pre-filter `agent_id` qua query param.
- **Agent Diagnostics & Activity + Inventory Deep-Link:**
  - `src/features/web-dashboard/fleet-management/components/agent-detail/{agent-diagnostics-tab.tsx,agent-diagnostics-health-section.tsx,agent-diagnostics-logs-section.tsx,agent-activity-section.tsx,agent-activity-item.tsx}` — Diagnostics health/logs viewer (`.log` download) + per-agent Audit Activity + `Open in Audit Log` deep-link.
  - `src/features/web-dashboard/fleet-management/components/inventory/fleet-inventory-filters.tsx` — Fix `lastEmittedKeyRef` để không reset `selectedAgentId` khi jump từ Deployments/Policies/Audit sang `/fleet`.
  - `src/hooks/fleet/use-fleet-config-queries.ts`, `src/types/fleet-rollout.ts` — Suppress 409 error toast trên diagnostics query; widen `FleetAuditEvent.event_schema_version` thành `string | number`.

#### B. API Topology Search & Unified Monitoring Rail
- `src/hooks/asset/{use-asset-queries.ts,use-asset-topology-queries.ts}` — Thêm `suppressErrorToast` cho `useAssetListQuery`/`useRackListQuery` và `search`/`isError`/`refetch` cho `useAllRetiredRoomsQuery`.
- `src/components/common/hierarchical-tree/{types.ts,index.tsx,SiteItem.tsx,RoomItem.tsx,RackItem.tsx}` — Hỗ trợ `selectionMode` (`topology` | `monitoring`), `nodeSearchScope` (`all` | `placed`), `includeArchivedInSearch`.
- `src/components/common/hierarchical-tree/{useTopologyNodeSearch.ts,NodeSearchResults.tsx,useArchivedTopologySearch.ts,ArchivedSearchResults.tsx,TreeCollapseToggle.tsx}` — Debounced search Node (name/serial), Unplaced/Retired Racks & Retired Rooms.
- `src/features/web-dashboard/asset-management/components/hierachical-tree.tsx` — Bật `selectionMode="topology"`, `nodeSearchScope="all"`, `includeArchivedInSearch`.
- `src/features/web-dashboard/monitoring/components/monitoring-hierarchical-tree.tsx` — Docked rail chuẩn Blueprint CAD (`w-72` / collapsed `w-10`, `< md` drawer, `bg-surface-1`, URL param sync, `nodeSearchScope="placed"`).

#### C. Permission-Based Route Protection & Notifications
- `src/lib/auth/{auth-permissions.ts,ticket-access.ts}` — Gate route & notification theo `effective_permissions` và `status === 'ACTIVE'`; rule tạm `isAdminUser(user)` trả `false` cho `/tickets/*` và `canAccessTicketNotifications`.
- `src/components/auth/protected-route.tsx`, `src/app/(auth)/layout.tsx`, `src/app/403/page.tsx` — Redirect theo permission và `getDefaultHomePath(user)`.
- `src/components/layout/web-dashboard/{sidebar.tsx,ticket-notification-center.tsx}`, `src/features/web-dashboard/tickets/{ticket-route-guards.tsx,components/ticket-detail-panel.tsx}`, `src/features/web-dashboard/asset-management/hooks/useAssetPermissions.ts` — Ẩn nav/action và xử lý `403` êm trong notification center.

#### D. Grafana-Embedded Infrastructure Monitoring & Cleanup
- `docs/local/monitoring/grafana-embed-catalog.md` — Tài liệu hóa toàn bộ 4 dashboards, 44 panels, mẫu Share -> Embed `src`, bảng khử trùng lặp (`44` Overview / `35` Rack / `32` Node), và hướng dẫn nối BE.
- `src/lib/grafana/{build-grafana-url.ts,index.ts}` — `validateGrafanaBaseUrl`, `buildGrafanaPanelUrlWithBase` (bỏ `refresh=` khi chọn `off`), `getGrafanaBaseUrl()` & `buildGrafanaPanelUrl()` (`server-only`).
- `src/components/monitoring/grafana-panel.tsx` — Generic async Server Component dùng `await connection()` + `buildGrafanaPanelUrl`.
- `src/features/web-dashboard/monitoring/lib/{grafana-catalog-types.ts,grafana-catalog.ts}` — Registry 4 tabs (`host`, `containers`, `traces`, `pipeline`), 44 panels, scope filtering (`getTabsForScope`, `resolveActiveTab`).
- `src/features/web-dashboard/monitoring/lib/{monitoring-target-resolver.ts,grafana-config-context.tsx}` — `resolveMonitoringBinding` mặc định `$__all` (tự chuyển `be_contract` khi có `beTelemetryHost`/`beVariables`), `mergeGrafanaVariables` (không truyền `var-host` vào `pipeline`), và React Context truyền `grafanaBaseUrl`.
- `src/features/web-dashboard/monitoring/components/{monitoring-shell.tsx,monitoring-toolbar.tsx,grafana-embed-frame.tsx,grafana-panel-focus-modal.tsx,monitoring-grafana-workspace.tsx,rack-context-strip.tsx,node-context-strip.tsx,monitoring-loading-state.tsx,overview-monitoring-view.tsx}` — Workspace Blueprint CAD (sticky toolbar chỉ có Time Range & Auto-Refresh, panel card chỉ có nút Expand -> Focus Modal, Rack/Node context strips dùng v1 Asset & Fleet Runtime hooks).
- `src/app/(private)/(web-dashboard)/monitoring/{layout.tsx,page.tsx,[rackId]/page.tsx,[rackId]/[nodeId]/page.tsx}` — `layout.tsx` là async Server Component gọi `await connection()`; `page.tsx` Overview (4 tabs / 44 panels); `[rackId]/page.tsx` & `[rackId]/[nodeId]/page.tsx` dùng v1 `useRackQuery`, `useAssetListQuery`, `useAssetQuery`, `useRoomQuery`, `useFleetAgentRuntimeQuery` (thay thế `useNodeContextQuery` bị kẹt spinner).
- **Đã xóa 21 file Monitoring legacy:** `monitoring-telemetry-viewport.tsx`, `rack-telemetry-viewport.tsx`, `rack-*` & `node-level/*` components, `lib/constant.ts`, `lib/utils/*`, `hooks/monitoring/*`, `stores/{node,rack}-monitoring-store.ts`, `src/lib/socket/socket-manager.ts`, `src/services/monitoring/monitoring-service.ts`, `src/types/monitoring.ts`, kèm xóa `MONITORING_ENDPOINTS` (`src/lib/react-query/api-endpoint.ts`) và `queryKeys.monitoring` (`src/lib/react-query/query-keys.ts`). `package.json` giữ nguyên.

---

### 3. Technical Decisions & Codebase Conventions
- **UI & Styling (`DESIGN.md` Blueprint CAD Operate Mode):**
  - Solid `bg-surface-1` / `bg-surface-2`, `1px border-border`, `IBM Plex Sans` + `IBM Plex Mono` `tabular-nums`, font tối thiểu `>= 12px`, Dark/Light parity (`next-themes` `resolvedTheme`), **không** `backdrop-blur`, **không** neon glow hay pulsing badge.
- **Quy tắc riêng cho `/monitoring`:**
  - `/monitoring` là **Infrastructure Monitoring**, tách biệt hoàn toàn với `/fleet` (tránh gọi UI Monitoring là "Fleet").
  - **Không** có nút `Refresh now` (chỉ có Time Range `15m | 1h | 6h | 24h | 7d` và Auto-Refresh `5s | 15s | 30s | Off`).
  - **Không** có nút/link `Open in Grafana` (chỉ giữ nút Expand mở Focus Modal).
  - Chỉ mount `<iframe>` của tab đang active; scope Node loại bỏ 3 panels dư thừa (`panel-101`, `panel-102`, `panel-2`); `Telemetry Pipeline` (`arimms-pipeline-health`) chỉ hiển thị ở Overview (Rack/Node có link điều hướng sang `/monitoring?tab=pipeline`).
- **Next.js 16 & React 19 (`AGENTS.md`):**
  - Server Components đọc runtime env phải gọi `await connection()` từ `'next/server'`.
  - Mọi component dùng `useSearchParams()` phải bọc trong `<Suspense>`.
  - Tránh synchronous `setState` trong `useEffect` (`react-hooks/set-state-in-effect`): dùng pattern `loadedSrc !== src` cho iframe skeleton và `useSyncExternalStore` cho hydration check.
  - Mọi file `src/` mới/sửa giữ `<= 300 LOC`, `0` `any`, `npx eslint --max-warnings 0`.
- **Node ESM Test Runner (`node --experimental-strip-types --test`):** Không resolve `@/` alias; các file logic thuần mà `tests/*.test.mjs` import (`src/lib/auth/ticket-access.ts`, `src/lib/grafana/build-grafana-url.ts`, `src/features/web-dashboard/monitoring/lib/{grafana-catalog.ts,monitoring-target-resolver.ts}`) dùng relative imports.
- **Contracts tham chiếu:** `docs/shared` (`047a7b3`, Fleet `9cb4565`), Asset Topology OpenAPI (`/api/v1/asset-topology/*`), Grafana solo-panel embeds (`/d-solo/{uid}/{slug}`).

---

### 4. Known Issues, Blockers & Workarounds
- **BE chưa có Telemetry Host Mapping:** `/monitoring/[rackId]` và `/monitoring/[rackId]/[nodeId]` chưa thể map `rackId`/`nodeId`/`agentId` sang biến `host` trong Grafana. **Workaround:** `resolveMonitoringBinding` mặc định `variables.host = '$__all'` (`source: 'default_fallback'`) và hiện cảnh báo amber nhẹ trên Context Strip; khi BE bổ sung contract chỉ cần nối `beTelemetryHost`.
- **Grafana `root_url` lệch origin:** Grafana server cấu hình `root_url = http://localhost:3000`, nên snippet Share -> Embed trả về `http://localhost:3000/d-solo/...`. **Workaround:** FE luôn build URL qua `GRAFANA_BASE_URL` / `NEXT_PUBLIC_GRAFANA_BASE_URL` / fallback `https://msi.tailfd1840.ts.net`.
- **Tạm chặn `IT_ADMIN` vào Ticket (theo yêu cầu người dùng):** `canAccessRoutePath` và `canAccessTicketNotifications` trong `src/lib/auth/{auth-permissions.ts,ticket-access.ts}` hard-block `IT_ADMIN` khỏi `/tickets/*` (-> `/403`) và notification bell dù có `ticket:read`; các role khác check hoàn toàn theo permission.
- **CORS trên Vercel Production (đã chẩn đoán, chưa sửa theo phạm vi hỏi):** `next.config.ts` có rewrite `/api/v1/:path*`, nhưng `shouldUseLocalApiProxy` trong `src/lib/http/http-wrapper.ts:175-178` chỉ bật proxy khi `process.env.NODE_ENV === 'development'`. Khi deploy Vercel production, browser gọi thẳng `NEXT_PUBLIC_API_URL` nên cần BE allow CORS cho Vercel origin (hoặc bật proxy trên production).
- **Contract Drift `FleetAuditEvent.event_schema_version`:** Staging trả số `2` thay vì string; FE đã widen thành `string | number` trong `src/types/fleet-rollout.ts`.
- **Failure sẵn có không liên quan:** 2 test mocked trong `e2e/iam-auth.spec.ts` fail trước đó do lệch DOM selector ở User Management & `/account/setup`.
- **Ghi chú Windows PowerShell 5.1 & HTTP Mock:** File path chứa `(private)`/`(web-dashboard)` cần single-quote khi chạy `eslint`; dùng `Get-Content -LiteralPath` cho `[rackId]`/`[nodeId]`; endpoint cursor list qua `httpGetCursorListOptionalMeta` yêu cầu mock `pagination: { type: 'cursor', next_cursor: null }`.

---

### 5. Runtime Environment & Verification Status
- **Environment & Auth:**
  - `GRAFANA_BASE_URL` (server runtime, ưu tiên) / `NEXT_PUBLIC_GRAFANA_BASE_URL` (fallback) -> mặc định `https://msi.tailfd1840.ts.net`.
  - `NEXT_PUBLIC_API_URL` dùng cho rewrite `/api/v1/:path*` trong `next.config.ts`.
  - Staging admin account đã dùng kiểm thử: `it-admin@example.test`.
- **Trạng thái kiểm tra gần nhất (đều đã chạy và pass sau chỉnh sửa cuối cùng của từng đợt):**
  - `node --experimental-strip-types --test tests/monitoring-grafana.test.mjs`: **4 passed, 0 failed**.
  - `pnpm test:ticket` (`tests/wf04-ticket.test.mjs`): **10 passed, 0 failed**.
  - `npx tsc --noEmit`: **exit 0**.
  - `npx eslint --max-warnings 0`: **exit 0** trên toàn bộ các file mới/sửa (Monitoring/Grafana, Tree, Auth, Fleet).
  - **LOC & `any` audit:** Mọi file `src/` mới/sửa của Monitoring/Tree/Auth đều `<= 279 LOC` (`grafana-catalog.ts` `263`, `monitoring-grafana-workspace.tsx` `244`), `0` `any`.
  - `npx playwright test e2e/monitoring-grafana.spec.ts e2e/topology-search-and-permissions.spec.ts` *(mocked BE + Grafana HTML stub)*: **5 passed (33.6s)**.
  - `npx playwright test e2e/fleet-management.spec.ts`: **4 passed (18.0s)**.
  - `npx playwright test e2e/fleet-phase4.spec.ts`: **2 passed (16.5s)**.

---

### 6. Cập nhật Đợt 2 — Stack Builder, Egress Lock, SecretGuard & Batch 2 (`docs/shared@0a2c507`)
- **Mode B Remote Binary Upgrade (`docs/shared@0a2c507` / PR #22):**
  - Bổ sung UI nâng cấp binary `ar-imms-otelcol` trên Agent Detail (`AgentBinaryUpgradeModal`, nút **Upgrade Binary** trong `AgentDetailHeader`) gọi `POST /api/v1/fleet/agents/{agentId}/restart` với `{ upgrade_binary: true, target_version }` + `Idempotency-Key`.
  - Mở rộng `AgentOperationBanner` (`GET /api/v1/fleet/operations/{operationId}`) hiển thị `type: "BINARY_UPGRADE"`, version transition `previous_version → new_version ?? target_version`, `package_status` (`PENDING | DOWNLOADING | INSTALLING | INSTALLED | INSTALL_FAILED`), và badge `Auto-Rolled Back`.
  - Bổ sung `FLEET_SKIP_REASON_LABEL` (`AGENT_NOT_FOUND_OR_REVOKED`, `INCOMPATIBLE_RUNTIME`, `MISSING_ENV_VARS`) và chuẩn hóa enum `FleetInvitationStatus` (`PENDING | REDEEMED | CANCELLED | EXPIRED | UNKNOWN`).
- **Templates & Stack Builder (`P1`, `P2`):** Nâng cấp `ComposerTemplatePicker` thành **Stack Builder** hỗ trợ multi-select tối đa 10 template theo nhóm `host | redis | postgresql | docker | application`, lọc OS (`all | linux | windows`), `inherit_live`, đồng bộ `POST /api/v1/fleet/templates/instantiate-bundle` payload `{ items, inherit_live }`, và xử lý xung đột `400 TEMPLATE_BUNDLE_CONFLICT`.
- **Managed Egress Lock:** Khóa exporter `otlphttp`/`otlp_http` (`endpoint` + `auth` + Remove + Unwire) trong Visual Composer (`lib/fleet-composer-egress.ts`) và khóa thêm custom exporter từ `ComposerCatalogRail` (chỉ định hướng chuyển sang Raw YAML).
- **SecretGuard `${env:VAR:-default}` (`P3`) & Agent Env Readiness (`P5`):** Chặn và hỗ trợ 1-click convert `${env:VAR:-default}` trong Composer & Raw YAML AST (`fleet-composer-secrets.ts`, `fleet-yaml-ast.ts`); hiển thị `referenced_env_vars` kèm CLI stdin-safe `printf '%s' '<VALUE>' | agentctl env set <VAR>`, hiển thị `runtime.configured_env_keys` (`AgentRuntimeEnvSection` / `AgentConfigTab`), `missing_env_vars` ở `RevisionCompatibilityModal`, và mục **Bootstrap CA Certificates** (`fleet.crt`, `ingress.crt`) + bootstrap script `export AR_IMMS_FLEET_INVITATION_TOKEN=... | sudo -E bash` / `irm ... | iex`.
- **Khôi phục Batch 2 UI (`docs/shared@b027cdb`):**
  - Deployments: `strategy` (`immediate | canary | rolling`), `canary_percent`, `wave_size`, `failure_threshold_percent`, `auto_rollback`, `scheduled_at`, `wave_index`, trạng thái `SCHEDULED | PAUSED | ROLLED_BACK`.
  - Policies: `priority` (`-1000..10000`), `selector_cel`, `clear_selector_cel`, ranking 4 tầng (`priority -> key_count -> updated_at -> policy_id`).
  - Audit Log: `Verify Chain` (`verify_hash_chain=true`) và `Export NDJSON` / `Export CEF` (`export=ndjson|cef`).

---

### 7. Cập nhật Monitoring & Incidents Contract Alignment (`docs/shared@3109d6e`)
- **Incidents & SSE Stream:**
  - Mở rộng `src/types/incident.ts` với `InvestigationRun` (`REQUESTED | RUNNING | COMPLETED | FAILED | TIMED_OUT`), `IncidentDetail.investigation_runs[]`, đủ 7 SSE domain events (`+ investigation_requested`, `investigation_started`, `investigation_failed`), và `event_id` / `investigation_id` / `failure_code`.
  - Tách pure helper `src/services/incidents/incident-stream-parser.ts`; sửa `incident-stream.ts` dừng sạch khi gặp `403` hoặc refresh `401` thất bại; sửa `use-incident-stream.ts` bỏ qua `heartbeat` (25s) và chỉ invalidate alerts theo nhóm event liên quan.
  - Bổ sung `ai-investigation-runs-panel.tsx`, `InvestigationRunStatusBadge`, xử lý `FAILED`/`TIMED_OUT` + `failure_code` trong War Room & Quick Drawer, cập nhật toast `POST /confirm` theo ngữ nghĩa `OPEN`, và đẩy bucket đơn (`candidates`, `verifying`) lên server-side query param kèm deep-link URL params (`<Suspense>`).
- **Maintenance Activities (`ISSUE-B3-05`):**
  - Thêm `isMaintenanceApiUnavailable(error)` (`404`/`501`) + `suppressErrorToast` trong `use-maintenance-queries.ts` và component `MaintenanceUnavailableNotice` hiển thị trạng thái trung tính "Pending Backend (`ISSUE-B3-05`)" ở `/maintenance` và War Room `Maintenance` tab, đồng thời vô hiệu hóa nút Create/Convert từ AI draft khi BE chưa implement controller (vẫn giữ nguyên full flow khi API trả `200`).
- **Monitoring, Live Alerts & Asset Graph:**
  - Thêm `asset-graph-host-matcher.ts`; `/monitoring/[rackId]/[nodeId]` tự động tra cứu `GraphNode.hostname` từ `GET /api/v1/asset-graph` để bind `var-host` (fallback `$__all`), kèm badge firing alerts và cross-link tới `/incidents/alerts`, `/incidents`, `/incidents/graph`.
  - `/incidents/alerts` đọc URL search params và hiển thị `Manual Refresh` khi user chỉ có `monitoring:read`.
  - `/incidents/graph` dùng Topology dropdowns (fallback input), thêm `asset-graph-snapshot-tables.tsx` (tab `Edges` + xác nhận xóa 2 bước + tab `Nodes` với `labels`/link Monitoring), và hiển thị `labels` + `Open Monitoring` trong `BlastRadiusExplorer`.

---

### 8. Cập nhật bổ sung Asset Topology (Register Node, Edit Rack Presets, Smart Retire/Delete, Node Card & Hardware)
- **Register Asset & Edit Rack:**
  - `asset-form-modal.tsx`: bỏ selector `Asset type` (create) và badge `Asset type` (edit), gửi cố định `asset_type: 'NODE'`.
  - `edit-rack-form.tsx`: bổ sung nút preset capacity `24U | 42U | 48U` đồng bộ với `create-rack-form.tsx`.
- **Detail Panels (`rack-detail-panel.tsx`, `node-detail-panel.tsx`, `node-overview-section.tsx`):**
  - Thêm `<Stat>` **QR mapping** (`ACTIVE` / `UNMAPPED`) qua `useActiveQrMapping` trên cả Rack và Node panel.
  - Thêm `<Stat>` **Bound agent** (`BOUND` kèm `<ArrowUpRight />` link sang `/fleet` chọn đúng `agent_id` / `UNBOUND`) trong `NodeOverviewSection`, giữ nguyên dòng `Bound Fleet Agent` trong `<dl>` (gỡ icon link dư thừa), và bỏ dòng `Asset type`.
- **Smart Retire & Smart Delete (`batch-topology-detach.ts`, `purge-attached-list.tsx`, `retire-room-modal.tsx`, `confirm-activate-retire-modal.tsx`, `purge-modal-copy.ts`, `confirm-purge-modal.tsx`):**
  - Retire Room/Rack khi còn racks/nodes đang gắn sẽ liệt kê đầy đủ danh sách và đổi nút thành **`Unplace all & Retire`** (unplace/unmap tuần tự kèm chuỗi ETag `If-Match`, không xóa, xong mới retire).
  - Delete (Purge) cho Room/Rack/Node tự động gỡ mọi điều kiện có thể gỡ (unmap nodes, unplace rack, deactivate QR) trước khi `purge` với nhãn nút rõ nghĩa (`Deactivate & Delete permanently`, `Unplace all & Delete permanently`, `Unplace, Deactivate & Delete`, `Unmap & Delete permanently`, `Unmap, Deactivate & Delete`), chỉ giữ hard blocker cho `Site` còn Room và `Node` đang `MAINTENANCE`.
- **Node Card & Hardware Specifications:**
  - `unmapped-drawer-cards.tsx` (`UnplacedNodeCard`): gỡ badge `NODE` & `lifecycle_state` ở header, thay bằng badge `AGENT BOUND` / `NO AGENT`; bố cục body 2 cột (trái attribute / phải value) gồm `Status`, `Hostname` (nếu có), và `ID`.
  - `node-hardware-section.tsx` & `src/types/assets.ts`: hiển thị trọn vẹn 9 trường `hardware` mới (`cpu_arch`, `ip_addresses[]` có nút `Show all`, `hostname`, `serial_number`, `primary_ip` + badge `PRIMARY`, `os`, `os_version`, `vendor`, `observed_at` UTC), hỗ trợ copy nhanh từng IPv4/IPv6/hostname/serial.
  - `/monitoring/[rackId]/[nodeId]`: fallback `beTelemetryHost` thêm `asset.hardware?.hostname` khi Asset Graph chưa có `hostname`.

---

### 9. Đồng bộ Fleet & Asset Topology theo `docs/shared@3d5dacd` (PR #24) + Thiết kế lại Enroll / Re-enroll UX
- **Asset Topology lifecycle & cache invalidation:**
  - `useUnmapAssetMutation` (`src/hooks/asset/use-asset-mutations.ts`): bỏ `invalidateFleetBindings()` vì `DELETE /assets/{asset_id}/placement` giữ nguyên active Fleet Agent binding để đổi Rack không cần re-enroll; giữ nguyên invalidation ở `useRetireAssetMutation` và `usePurgeAssetMutation`.
  - `lifecycle-modal-copy.ts`, `confirm-activate-retire-modal.tsx`, `node-detail-panel.tsx`, `asset-store.types.ts`: bổ sung `hasBoundAgent?: boolean`; `unmap-node` giữ copy ngắn gọn (không thêm cảnh báo); `unretire-node` gỡ câu legacy `"Enrollment gate remains closed until opened separately."`; `retire-node` cảnh báo rõ active Fleet Agent binding bị revoke vĩnh viễn.
  - `purge-modal-copy.ts`, `confirm-purge-modal.tsx`: nêu rõ `purge` node cũng revoke active Fleet Agent binding và hủy pending enrollment invitations (thêm dòng cảnh báo cụ thể khi `hasBoundAgent`).
  - `node-slot-grid.tsx`: gỡ tooltip legacy `'Resolve pending Fleet gate operation first'`.
- **Revoke Agent terminology & cache invalidation:**
  - `useUnlinkFleetAssetAssociationMutation` (`src/hooks/fleet/use-fleet-inventory-mutations.ts`): invalidate thêm `queryKeys.fleetInventory.agents.summary` và `queryKeys.asset.assets.all`.
  - `agent-detail-header.tsx` & `agent-unlink-modal.tsx`: đổi nhãn sang **`Revoke Agent`** / **`Confirm Revoke`** và cập nhật mô tả theo `GLOSSARY.md` (revoke vĩnh viễn enrollment generation & OpAMP/OTLP credentials, xóa bound agent khỏi node, ngắt phiên OpAMP, không gỡ binary trên host).
- **Ordinary Enroll & Targeted Re-enroll (bỏ nhập UUID thủ công + redesigned 1-column Operate layout):**
  - `fleet-enrollment-eligibility.ts`: pure helper kiểm tra điều kiện cho cả Ordinary Enroll (`ASSET_TYPE === NODE`, `ACTIVE`, đã đặt Rack, chưa có `agent_id`) và Targeted Re-enroll (`REVOKED`, không còn association `ACTIVE`, còn node history, node tồn tại & `ACTIVE` & đã đặt Rack & chưa có active agent khác).
  - `enroll-agent-modal.tsx`, `enroll-node-picker.tsx`, `enroll-confirm-step.tsx`: bỏ toàn bộ field nhập ID thủ công, chuyển sang luồng 3 bước `1. Select Node` (single-select radio list có search + filter `All`/`Eligible`) → `2. Confirm` → `3. Invitation Ready` (luôn gửi ordinary `{ node_id }`).
  - `agent-re-enroll-modal.tsx` (mở từ nút `Re-enroll` trong `AgentDetailPanel`): tự động kiểm tra điều kiện node liên kết; không thỏa hiển thị thông báo lỗi/link `/assets`; thỏa hiển thị `Confirm` và gửi `{ node_id, target_agent_id: agent_id.toLowerCase() }`.
  - `enroll-token-result.tsx`, `enroll-command-box.tsx`, `enroll-ca-section.tsx`, `enroll-session-history.tsx`: chuyển sang layout 1 cột (`max-w-2xl`), bỏ banner vàng đầu modal, token 1 dòng gắn nút Copy, terminal 2 tầng có 3 tab (`Linux (bash)` | `Windows (PS)` | `Re-enroll (agentctl)`), link tải CA gọn 1 dòng ở footer (`fleet.crt` · `ingress.crt`), và lịch sử phiên thu gọn kèm badge `Pinned` cho targeted invitation.
- **Unit tests:** Cập nhật `tests/asset-topology-helpers.test.mjs` và thêm `tests/fleet-enrollment-eligibility.test.mjs`.

---

### 10. Đồng bộ Part 1 — Maintenance Activities theo `maintenance-v1.openapi.yaml` (`docs/shared@f21ce22`)
- **Types, Service & Mutations:**
  - `src/types/maintenance.ts`: cập nhật `MaintenanceStatus`, `MaintenanceOutcome` (`RESOLVED_CONFIRMED | PARTIAL | UNRESOLVED | INSPECTION_ONLY | NO_ACTION`), `MaintenanceStepStatus` (`PENDING | IN_PROGRESS | COMPLETED | SKIPPED | FAILED`), đổi `checklist` → `steps` (có `recorded_by`, `recorded_at`; bỏ `evidence_refs`), thêm `description`, `requires_asset_lock`, `assigned_to`, `outcome_note`, `abort_reason`, `cancel_reason`, `created_by`/`started_by`/`completed_by`, `started_at`/`completed_at`, và filter `asset_id`.
  - `maintenance-service.ts`: đổi `recordStep` từ `POST` sang **`PATCH`** (bỏ `Idempotency-Key` trên `PATCH`).
  - `use-maintenance-mutations.ts`: invalidate `queryKeys.asset.assets.all` khi `activity.requires_asset_lock === true`.
- **UI & RBAC:**
  - Thêm `maintenance-helpers.ts` (`normalizeMaintenanceAssetIds`, `countCompletedMaintenanceSteps`) và `start-maintenance-confirm-modal.tsx` (xác nhận khóa `MAINTENANCE` khi `requires_asset_lock === true`).
  - Cập nhật `create-maintenance-modal.tsx`, `maintenance-checklist-builder.tsx`, `complete-maintenance-modal.tsx`, `abort-cancel-maintenance-modal.tsx`, `maintenance-checklist-runner.tsx`, `maintenance-table.tsx`, `maintenance-detail-drawer.tsx`, `maintenance-workspace-view.tsx` (thêm filter `asset_id`), `incident-maintenance-tab.tsx`, và `maintenance-unavailable-notice.tsx`.
  - Sửa RBAC nút **Abort** sang `maintenance:manage` (`canManageMaintenance`).
- **Tests:** Bổ sung unit test trong `tests/incident-monitoring-alignment.test.mjs`; cập nhật mock & test `PATCH`/RBAC trong `e2e/helpers/incidents-mocks.ts` và `e2e/incidents-flow.spec.ts`.

---

### 11. Đồng bộ Part 2 — Monitoring & Incidents theo `monitoring-incident-v1.openapi.yaml` (`docs/shared@f21ce22`)
- **Endpoints, Types, Service, Stream & Mutations:**
  - `api-endpoint.ts`, `incident-service.ts`, `use-incident-mutations.ts`: thêm `POST /incidents/{id}/investigate` (`retryInvestigation`, `202`) và `POST /incidents/{id}/feedback` (`submitFeedback`, `201`, Knowledge Flywheel Qdrant `incident_cases`).
  - `src/types/incident.ts`: thêm `InvestigationReportStatus` (`ok | degraded | abstain`), `InvestigationTimelineEntry`, `InvestigationCitation`, mở rộng `InvestigationReport` (`status`, `snapshot_id`, `onset_at`, `timeline`, `rag_abstained`, `abstain_reason`, `citations`, `summary`, `worklog_draft`, `release_id`), `IncidentDetail` (`severity_overridden`, `dismiss_reason`, `resolution_summary`, `closure_note`, `last_alert_at`), `IncidentSseEvent` (`previous_status`, `retry`, `model`, `top_root_asset_ref`), và feedback types.
  - `incident-stream-parser.ts`: parse thêm `previous_status`, `retry`, `model`, `top_root_asset_ref`.
- **Lifecycle rules & War Room UI:**
  - `incident-constants.ts`: mở rộng `canPrepareTicketDraft` (`OPEN | INVESTIGATING | REMEDIATING`), proactive `canResolve` (`OPEN | INVESTIGATING | REMEDIATING | VERIFYING`), thêm `canRetryInvestigation` và `canSubmitFeedback`.
  - Thêm `incident-feedback-modal.tsx`, `ai-investigation-evidence-sections.tsx`, và `InvestigationReportStatusBadge`.
  - Cập nhật `ai-investigation-tab.tsx`, `ai-investigation-runs-panel.tsx`, `incident-war-room-view.tsx`, `resolve-close-modal.tsx`, `incident-context-rail.tsx`, và `incident-quick-drawer-body.tsx`.
- **Tests:** Mở rộng `tests/incident-monitoring-alignment.test.mjs`, `e2e/helpers/incidents-mocks.ts`, và `e2e/incidents-flow.spec.ts`.

---

### 12. Đồng bộ Part 3 — Asset Manual Maintenance State theo `asset-topology-v1.openapi.yaml` (`docs/shared@f21ce22`)
- **Endpoint, Types, Helper, Service & Mutation:**
  - `src/lib/react-query/api-endpoint.ts` (`ASSET_ENDPOINTS.ASSET_MAINTENANCE_STATE`): bổ sung `POST /api/v1/asset-topology/assets/{asset_id}/maintenance-state`.
  - `src/types/assets.ts`: thêm `AssetMaintenanceTargetState`, `AssetApiMaintenanceStateRequest`, và `AssetApiMaintenanceStateResponse`.
  - `src/features/web-dashboard/asset-management/lib/utils/maintenance-state.ts`: pure helper gồm `getNextMaintenanceTargetState`, `buildMaintenanceStatePayload` (trim & bỏ hẳn `ticket_id` khi rỗng, validate `reason` `1..1000` và `ticket_id` `<= 128`, chặn node `RETIRED`), và `parseMaintenanceStateResponse` (chấp nhận cả JSON phẳng theo OpenAPI lẫn envelope `{ data, meta }`).
  - `src/services/asset/asset-service.ts`: dùng `requestRawResponse` thay vì `httpRequestSingle` để không báo lỗi `INVALID_RESPONSE` khi BE trả JSON phẳng theo contract.
  - `src/hooks/asset/use-asset-mutations.ts`: thêm `useUpdateAssetMaintenanceStateMutation()` invalidate `assets.all`, `assets.detail(assetId)`, và `racks.all`.
- **RBAC & UI:**
  - `useAssetPermissions.ts`: bổ sung `canManageMaintenanceState = canReadAssets && hasPermission(user, 'maintenance:manage')` (tách khỏi `asset:manage` và `IT_ADMIN`).
  - Thêm `asset-maintenance-state-modal.tsx` (`DESIGN.md` Operate mode, hiển thị node/ID/chuyển trạng thái, notice audit & suppression, `Reason` bắt buộc, `Ticket ID` tùy chọn, inline error & toast).
  - Cập nhật `node-detail-actions.tsx` & `node-detail-panel.tsx`: hiển thị nút `Enter Maintenance` / `Unlock Maintenance` cho user có `maintenance:manage` trên node chưa `RETIRED`; hiển thị badge `MAINTENANCE` ở header khi `lifecycle_state !== 'ACTIVE'`.
- **Tests:** Bổ sung unit test trong `tests/asset-topology-helpers.test.mjs` và E2E test cho `OPERATOR` có `maintenance:manage` (với mock JSON phẳng) trong `e2e/topology-search-and-permissions.spec.ts`.

---

### 13. Cải thiện luồng Revoke Sync, Session History, Auto-EXPIRED & tách bạch CLI Enroll / Re-enroll
- **Revoke async NATS convergence (`AgentDetailPanel`):**
  - `src/hooks/fleet/use-fleet-inventory-queries.ts`: mở rộng `useFleetAgentQuery` & `useFleetAgentRuntimeQuery` hỗ trợ `refetchInterval` callback có type an toàn (`FleetQueryRefetchInterval`).
  - `src/features/web-dashboard/fleet-management/hooks/useAgentRevocationSync.ts` (mới): tự động poll `GET /agents/{id}` và `GET /agents/{id}/runtime` mỗi `2s` (tối đa `30s`) khi `association_status === 'REVOKED'` hoặc vừa kích hoạt `Confirm Revoke` mà `trust_status !== 'REVOKED'` hoặc `runtime.live === true`.
  - `agent-detail-panel.tsx`, `agent-detail-header.tsx`, `agent-detail-modals.tsx`, `agent-unlink-modal.tsx`: thêm banner thông báo `Revocation syncing with Fleet Manager…` (kèm nút `Refresh` nếu quá `30s`), hiện nút `Re-enroll` ở trạng thái disabled (`Syncing revoke…`) cho đến khi `trust_status` chuyển sang `REVOKED` thì tự mở khóa.
- **Auto-`EXPIRED`, scoped `Session history` & chặn tạo trùng `PENDING`:**
  - `src/features/web-dashboard/fleet-management/lib/fleet-invitation-utils.ts` (mới, pure helpers không dùng `@/` runtime import): `resolveEffectiveInvitationStatus` (`PENDING` → `EXPIRED` khi `expires_at <= nowMs`), `isInvitationPending`, `getNextInvitationExpiryDelayMs`, `filterInvitationsForAgent`, `filterInvitationsForNode`, `findActivePendingInvitation`, `buildReEnrollCliCommand`.
  - `src/features/web-dashboard/fleet-management/hooks/useInvitationExpiryClock.ts` (mới): hẹn 1 timer chính xác tới mốc `expires_at` sớm nhất.
  - `enroll-session-history.tsx`, `enroll-token-result.tsx`, `enroll-confirm-step.tsx`: tự chuyển trạng thái hiển thị sang `EXPIRED` (màu amber), ẩn raw token & nút `Cancel token` khi không còn `PENDING`, mở khóa tạo token mới ngay khi cancel/expire.
  - `agent-re-enroll-modal.tsx`: lọc `Session history` riêng theo agent/node hiện tại (giữ in-memory Zustand), mở lại modal vào thẳng màn kết quả + luôn mở `Session history` kể cả khi mới có 1 token, và disable `Generate New Token` khi còn token `PENDING` chưa hết hạn.
  - `enroll-agent-modal.tsx`: cảnh báo và chặn tạo token trùng khi node đang chọn có token `PENDING` còn hạn trong phiên (kèm nút `View active pending token`).
- **Tách bạch command line Enroll vs Re-enroll:**
  - `enroll-command-box.tsx`: prop `flow: 'enroll' | 're-enroll'`; `enroll` chỉ hiện 2 tab cài mới (`install.sh` / `install.ps1`); `re-enroll` ẩn hẳn tab cài mới và chỉ hiện 2 tab `agentctl enroll --re-enroll` kèm env var token + ghi chú interactive wizard `agentctl enroll`.
- **Tài liệu đề xuất BE:**
  - `docs/handoffs/request-BE-update-fleet.md` (mới): ghi rõ 3 yêu cầu gửi team BE — (1) `GET /api/v1/fleet/invitations` & `GET /invitations/{id}` + server-side `409 ACTIVE_INVITATION_EXISTS`, (2) Command line / bootstrap riêng cho Re-enroll từ BE, (3) Đồng bộ trạng thái ngay sau `POST .../unlink`.
- **Tests:** Mở rộng `tests/fleet-enrollment-eligibility.test.mjs` bao phủ expiry, scoping, pending guard và `buildReEnrollCliCommand`.
