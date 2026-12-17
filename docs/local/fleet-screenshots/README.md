# Fleet Management — UI Screen Flow & Error State Screenshots

- **Kích cỡ Desktop:** `1440×900` (Dark mode — Blueprint CAD Operate theme)
- **Tổng số:** `5` phân hệ (`04-01` → `04-05`) · `62` ảnh màn hình

---

## Mục Lục Phân Hệ

| Folder | Route | Số ảnh | Nội dung chính |
|---|---|---|---|
| [04-01. Inventory](#04-01-inventory-20-screens) | `/fleet` | 20 | Inventory list, KPI cards, Enroll Agent, Agent Detail Drawer (3 tabs + 5 modals), lỗi 503/409/UUID/403 |
| [04-02. Configurations](#04-02-configurations-15-screens) | `/fleet/configurations` | 15 | Configuration Library, Revision Drawer, Compatibility Modal, Raw YAML Editor (`yaml@2.9.1`), Visual Composer (Graph/Form/Hybrid 2-way sync) |
| [04-03. Deployments](#04-03-deployments-11-screens) | `/fleet/deployments` | 11 | Bulk Deployments list, Hand-off banner, Wizard 4 bước (Pre-flight + Force Override), Live polling drawer, Per-target Rollback, 503/RBAC |
| [04-04. Policies](#04-04-policies-9-screens) | `/fleet/policies` | 9 | Policy Rules Table + Slide-over Inspector Drawer (`Conflicts`, `Overrides`, `Matched`), Form Create/Edit + Live Dry-run Preview, lỗi toggle/validate/503/RBAC |
| [04-05. Audit-Log](#04-05-audit-log-7-screens) | `/fleet/audit` | 7 | Global Audit Log 6 bộ lọc, Time Window popover, Detail Drawer (`Before/After` diff + JSON), `400 INVALID_AUDIT_CURSOR`, Empty & 503 |

---

## 04-01. Inventory (20 screens)

| STT | File | Mô tả |
|---|---|---|
| 01 | [04-01-01. Inventory-list-view.png](./04-01.%20Inventory/04-01-01.%20Inventory-list-view.png) | Màn hình chính `/fleet`: 4 KPI cards, filter bar, bảng agents (`ACTIVE`/`REVOKED`, bound/unbound) |
| 02 | [04-01-02. Inventory-filter-and-bulk-selection.png](./04-01.%20Inventory/04-01-02.%20Inventory-filter-and-bulk-selection.png) | Đang bật chip lọc `Trust Status: Active` + chọn nhiều checkbox hiện Bulk Action Bar (`Deploy Revision`) |
| 03 | [04-01-03. Inventory-invalid-uuid-filter-error.png](./04-01.%20Inventory/04-01-03.%20Inventory-invalid-uuid-filter-error.png) | Lỗi validate client khi nhập chuỗi không phải Node UUID vào ô tìm kiếm |
| 04 | [04-01-04. Inventory-enroll-agent-modal.png](./04-01.%20Inventory/04-01-04.%20Inventory-enroll-agent-modal.png) | Modal `Enroll Agent`: form nhập thủ công `Target Node UUID` và `Target Agent ID` |
| 05 | [04-01-05. Inventory-enroll-token-and-sync-pending.png](./04-01.%20Inventory/04-01-05.%20Inventory-enroll-token-and-sync-pending.png) | Kết quả one-time token, lệnh CLI `Linux (bash)`/`Windows (PS)`, trạng thái `SYNC_PENDING` + `Sync Now`, Session History |
| 06 | [04-01-06. Inventory-agent-detail-overview.png](./04-01.%20Inventory/04-01-06.%20Inventory-agent-detail-overview.png) | Agent Detail Drawer (45%) — Tab `Overview`: 3 Stat tiles, Host Context, `OpAMP Capabilities`, `Available Components` 12 cột |
| 07 | [04-01-07. Inventory-agent-detail-config-tab.png](./04-01.%20Inventory/04-01-07.%20Inventory-agent-detail-config-tab.png) | Tab `Config & Preview`: `Convergence State` (5-step stepper + `Hash Converged`), `Assignment & Governance` (`MANUAL` lock + `Release Lock` + IAM `Updated By`) |
| 08 | [04-01-08. Inventory-agent-detail-config-semantic-diff.png](./04-01.%20Inventory/04-01-08.%20Inventory-agent-detail-config-semantic-diff.png) | Tab `Config & Preview` bật `Diff vs Previous` (**Semantic Diff**) và bảng `Assignment History` (`Active` / `Superseded`) |
| 09 | [04-01-09. Inventory-agent-detail-assign-modal-incompatible.png](./04-01.%20Inventory/04-01-09.%20Inventory-agent-detail-assign-modal-incompatible.png) | Modal `Assign Config Revision`: badge `Incompatible · 1 missing` trên header + hộp `Missing Components (1)` |
| 10 | [04-01-10. Inventory-agent-detail-assign-modal-compatible-diff.png](./04-01.%20Inventory/04-01-10.%20Inventory-agent-detail-assign-modal-compatible-diff.png) | Modal `Assign Config Revision`: badge `Compatible` trên header + chế độ xem `Diff vs Current` |
| 11 | [04-01-11. Inventory-agent-detail-rollback-modal.png](./04-01.%20Inventory/04-01-11.%20Inventory-agent-detail-rollback-modal.png) | Modal `Rollback Config Revision`: danh sách ứng viên từ lịch sử agent + tự động hiển thị `Current → Target` YAML Diff |
| 12 | [04-01-12. Inventory-agent-detail-live-preview-modal.png](./04-01.%20Inventory/04-01-12.%20Inventory-agent-detail-live-preview-modal.png) | Modal `Live Snapshot & Processor Preview` sau khi Capture Snapshot + Run Preview (`BEFORE / AFTER` JSON + warnings) |
| 13 | [04-01-13. Inventory-agent-detail-unlink-modal.png](./04-01.%20Inventory/04-01-13.%20Inventory-agent-detail-unlink-modal.png) | Modal `Unlink Agent from Asset` hiển thị chi tiết Node/Asset/Agent/Association/Invitation |
| 14 | [04-01-14. Inventory-agent-detail-restart-confirm.png](./04-01.%20Inventory/04-01-14.%20Inventory-agent-detail-restart-confirm.png) | Hộp thoại xác nhận `Restart Collector via OpAMP` (`FleetConfirmDialog`) |
| 15 | [04-01-15. Inventory-agent-detail-operation-error-and-revoked.png](./04-01.%20Inventory/04-01-15.%20Inventory-agent-detail-operation-error-and-revoked.png) | Banner `Active Operation` hiển thị lỗi terminal `REQUIRES ATTENTION` kèm thông báo lỗi Supervisor |
| 16 | [04-01-16. Inventory-agent-detail-diagnostics-tab.png](./04-01.%20Inventory/04-01-16.%20Inventory-agent-detail-diagnostics-tab.png) | Tab `Diagnostics & Activity`: 4 Stat tiles, `Component Health` (có component lỗi + `Filter logs`), `Error Logs` (redaction + filters) |
| 17 | [04-01-17. Inventory-agent-detail-diagnostics-409-conflict.png](./04-01.%20Inventory/04-01-17.%20Inventory-agent-detail-diagnostics-409-conflict.png) | Live Diagnostics gặp lỗi `409 FLEET_CONFLICT` (banner amber + `Retry`) |
| 18 | [04-01-18. Inventory-agent-detail-activity-expanded.png](./04-01.%20Inventory/04-01-18.%20Inventory-agent-detail-activity-expanded.png) | `Agent Activity` mở rộng chi tiết `Before → After` + JSON payload + link `Open in Audit Log` |
| 19 | [04-01-19. Inventory-service-unavailable-503.png](./04-01.%20Inventory/04-01-19.%20Inventory-service-unavailable-503.png) | Màn hình lỗi `503 FLEET_UNAVAILABLE` trên `/fleet` kèm nút `Retry` |
| 20 | [04-01-20. Inventory-permission-denied.png](./04-01.%20Inventory/04-01-20.%20Inventory-permission-denied.png) | Màn hình `/403 Access denied` khi tài khoản thiếu quyền đọc `fleet:read` |

---

## 04-02. Configurations (15 screens)

| STT | File | Mô tả |
|---|---|---|
| 01 | [04-02-01. Configurations-library-list.png](./04-02.%20Configurations/04-02-01.%20Configurations-library-list.png) | Màn hình chính `/fleet/configurations`: sticky filter/search, bảng 8 cột (`Revision ID`, SHA-256, `Created By` IAM, row actions) |
| 02 | [04-02-02. Configurations-revision-detail-overview.png](./04-02.%20Configurations/04-02-02.%20Configurations-revision-detail-overview.png) | Revision Detail Drawer — Tab `Overview` (`Bulk Deploy`, `Check Compatibility`, `Clone to Visual Composer`, `Clone to YAML`, `Required Components`) |
| 03 | [04-02-03. Configurations-revision-detail-yaml-valid.png](./04-02.%20Configurations/04-02-03.%20Configurations-revision-detail-yaml-valid.png) | Tab `YAML` sau khi bấm `Re-validate` trả về badge `Valid` |
| 04 | [04-02-04. Configurations-revision-detail-yaml-invalid-jump.png](./04-02.%20Configurations/04-02-04.%20Configurations-revision-detail-yaml-invalid-jump.png) | Tab `YAML` khi `Re-validate` báo lỗi (`Invalid · 2 issues`) và click `L3` highlight đỏ dòng lỗi |
| 05 | [04-02-05. Configurations-compatibility-modal.png](./04-02.%20Configurations/04-02-05.%20Configurations-compatibility-modal.png) | Modal `Check Agent Compatibility` thể hiện đủ 4 trạng thái dòng (`Check`, `Compatible`, `Incompatible · 1 missing`, `Retry`) |
| 06 | [04-02-06. Configurations-raw-yaml-autocomplete.png](./04-02.%20Configurations/04-02-06.%20Configurations-raw-yaml-autocomplete.png) | `Raw YAML Editor`: Smart Autocomplete chips + Context Hint Bar theo vị trí con trỏ |
| 07 | [04-02-07. Configurations-raw-yaml-syntax-error.png](./04-02.%20Configurations/04-02-07.%20Configurations-raw-yaml-syntax-error.png) | `Raw YAML Editor`: bắt lỗi cú pháp AST real-time (highlight đỏ dòng/gutter, `L<line>:<col>`, khóa `Validate`) |
| 08 | [04-02-08. Configurations-raw-yaml-secret-guard.png](./04-02.%20Configurations/04-02-08.%20Configurations-raw-yaml-secret-guard.png) | `Raw YAML Editor`: cảnh báo AST **SecretGuard** + nút 1-click `Use ${env:...}` + lỗi `409 SECRET_LITERAL_REJECTED` |
| 09 | [04-02-09. Configurations-raw-yaml-validated-clone.png](./04-02.%20Configurations/04-02-09.%20Configurations-raw-yaml-validated-clone.png) | `Raw YAML Editor` (mở qua Clone): header `doc.commentBefore`, `Valid configuration`, `Required components` & mở nút `Save Revision` |
| 10 | [04-02-10. Configurations-composer-pipeline-graph.png](./04-02.%20Configurations/04-02-10.%20Configurations-composer-pipeline-graph.png) | `Visual Composer` — chế độ **Pipeline Graph** (SVG 3 cột + Catalog Rail + Schema Node Editor + Live YAML Preview) |
| 11 | [04-02-11. Configurations-composer-visual-form.png](./04-02.%20Configurations/04-02-11.%20Configurations-composer-visual-form.png) | `Visual Composer` — chế độ **Visual Form** (pipeline wiring checkboxes + accordion cấu hình node) |
| 12 | [04-02-12. Configurations-composer-template-picker.png](./04-02.%20Configurations/04-02-12.%20Configurations-composer-template-picker.png) | `Visual Composer` — mở popover `Starter Templates` (danh sách template + form tham số) |
| 13 | [04-02-13. Configurations-composer-twoway-hybrid-mode.png](./04-02.%20Configurations/04-02-13.%20Configurations-composer-twoway-hybrid-mode.png) | `Visual Composer` — tab `Edit YAML` (2-way sync) + banner amber bảo toàn khối Raw-only (`Preserved Raw-only blocks`) + `Save as Raw YAML` |
| 14 | [04-02-14. Configurations-composer-fallback-raw-yaml-error.png](./04-02.%20Configurations/04-02-14.%20Configurations-composer-fallback-raw-yaml-error.png) | `Visual Composer` — lỗi `409 FALLBACK_RAW_YAML` kèm nút `Continue in Raw YAML` |
| 15 | [04-02-15. Configurations-service-unavailable-503.png](./04-02.%20Configurations/04-02-15.%20Configurations-service-unavailable-503.png) | Màn hình lỗi `503 FLEET_UNAVAILABLE` trên `/fleet/configurations` kèm nút `Retry` |

---

## 04-03. Deployments (11 screens)

| STT | File | Mô tả |
|---|---|---|
| 01 | [04-03-01. Deployments-list-view.png](./04-03.%20Deployments/04-03-01.%20Deployments-list-view.png) | Màn hình chính `/fleet/deployments`: status filter, bảng 7 cột có progress bar đa màu (`IN_PROGRESS`, `COMPLETED`, `COMPLETED_WITH_FAILURES`) |
| 02 | [04-03-02. Deployments-handoff-and-dedup-banner.png](./04-03.%20Deployments/04-03-02.%20Deployments-handoff-and-dedup-banner.png) | **Queued Hand-off Banner** (`Revision ... queued` + `Resume Wizard` / `Clear`) sau khi nhận điều hướng từ Configuration Library |
| 03 | [04-03-03. Deployments-wizard-step1-revision.png](./04-03.%20Deployments/04-03-03.%20Deployments-wizard-step1-revision.png) | Wizard Step 1 (`Revision`): chọn revision + xem trước YAML & `Required Components` |
| 04 | [04-03-04. Deployments-wizard-step2-targets.png](./04-03.%20Deployments/04-03-04.%20Deployments-wizard-step2-targets.png) | Wizard Step 2 (`Targets`): chọn nhiều target, hàng `REVOKED` bị disable, lọc `All trust statuses` |
| 05 | [04-03-05. Deployments-wizard-step3-preflight.png](./04-03.%20Deployments/04-03-05.%20Deployments-wizard-step3-preflight.png) | Wizard Step 3 (`Pre-Flight`): 6 stat cards, dòng lỗi `Retry check`, `MANUAL` lock + checkbox `Force Override MANUAL Locks` |
| 06 | [04-03-06. Deployments-wizard-step4-confirm-override.png](./04-03.%20Deployments/04-03-06.%20Deployments-wizard-step4-confirm-override.png) | Wizard Step 4 (`Confirm`): thẻ `Target Revision` + `Rollout Breakdown` + hộp xác nhận bắt buộc gõ **`OVERRIDE`** |
| 07 | [04-03-07. Deployments-detail-in-progress-polling.png](./04-03.%20Deployments/04-03-07.%20Deployments-detail-in-progress-polling.png) | Deployment Detail Drawer `IN_PROGRESS` (badge `Polling live`, lưới 5 chỉ số) + banner `Idempotent replay matched existing deployment` |
| 08 | [04-03-08. Deployments-detail-completed-with-failures.png](./04-03.%20Deployments/04-03-08.%20Deployments-detail-completed-with-failures.png) | Detail Drawer `COMPLETED_WITH_FAILURES`: nút `Re-deploy Failed (1)`, target `FAILED` kèm `last_error`, `SKIPPED` (`Manual lock`), nút `Rollback` từng target |
| 09 | [04-03-09. Deployments-detail-target-rollback-confirm.png](./04-03.%20Deployments/04-03-09.%20Deployments-detail-target-rollback-confirm.png) | Hộp thoại xác nhận `Roll Back Target Agent?` (`FleetConfirmDialog`) |
| 10 | [04-03-10. Deployments-service-unavailable-503.png](./04-03.%20Deployments/04-03-10.%20Deployments-service-unavailable-503.png) | Màn hình lỗi `503 FLEET_UNAVAILABLE` trên `/fleet/deployments` kèm nút `Retry` |
| 11 | [04-03-11. Deployments-readonly-rbac.png](./04-03.%20Deployments/04-03-11.%20Deployments-readonly-rbac.png) | Giao diện chỉ có quyền `fleet:read` (ẩn `New Deployment` và các hành động rollout) |

---

## 04-04. Policies (9 screens)

| STT | File | Mô tả |
|---|---|---|
| 01 | [04-04-01. Policies-workspace-split-view.png](./04-04.%20Policies/04-04-01.%20Policies-workspace-split-view.png) | Danh sách `/fleet/policies`: Conflict Alert Banner, bảng rules (`Switch`, selector chips) + Slide-over `Policy Inspector` Drawer trên tab `Conflicts` kèm competing policy pills |
| 02 | [04-04-02. Policies-inspector-overrides-release-modal.png](./04-04.%20Policies/04-04-02.%20Policies-inspector-overrides-release-modal.png) | `Policy Inspector` tab `Overrides` + hộp thoại xác nhận `Release Manual Ownership Lock?` |
| 03 | [04-04-03. Policies-inspector-matched-tab.png](./04-04.%20Policies/04-04-03.%20Policies-inspector-matched-tab.png) | `Policy Inspector` tab `Matched` hiển thị các agent do policy quản lý (`POLICY` badge) |
| 04 | [04-04-04. Policies-create-modal-conflict-preview.png](./04-04.%20Policies/04-04-04.%20Policies-create-modal-conflict-preview.png) | Modal `Create Policy` 2 cột: Selector Builder + Revision Picker bên trái, Live Dry-run Preview (`Matched`/`Conflicts`/`Competing` + cảnh báo xung đột) bên phải |
| 05 | [04-04-05. Policies-create-modal-duplicate-key-error.png](./04-04.%20Policies/04-04-05.%20Policies-create-modal-duplicate-key-error.png) | Modal `Create Policy` hiển thị lỗi validate `Duplicate selector key` (viền đỏ) |
| 06 | [04-04-06. Policies-delete-confirm-modal.png](./04-04.%20Policies/04-04-06.%20Policies-delete-confirm-modal.png) | Hộp thoại xác nhận `Delete Policy?` (`FleetConfirmDialog` tone `danger`) |
| 07 | [04-04-07. Policies-toggle-error-banner.png](./04-04.%20Policies/04-04-07.%20Policies-toggle-error-banner.png) | Banner lỗi inline khi gạt `Switch` bật/tắt policy (`PATCH /policies/:id`) gặp xung đột từ server |
| 08 | [04-04-08. Policies-service-unavailable-503.png](./04-04.%20Policies/04-04-08.%20Policies-service-unavailable-503.png) | Màn hình lỗi `503 FLEET_UNAVAILABLE` trên `/fleet/policies` kèm nút `Retry` |
| 09 | [04-04-09. Policies-readonly-rbac.png](./04-04.%20Policies/04-04-09.%20Policies-readonly-rbac.png) | Giao diện chỉ có quyền `fleet:read` (ẩn `Create Policy`/Edit/Delete, khóa `Switch`) |

---

## 04-05. Audit-Log (7 screens)

| STT | File | Mô tả |
|---|---|---|
| 01 | [04-05-01. Audit-list-view.png](./04-05.%20Audit-Log/04-05-01.%20Audit-list-view.png) | Màn hình chính `/fleet/audit`: 6 bộ lọc, page size selector, bảng 7 cột (User IAM vs `SERVICE`/`SYSTEM`, resource links, revision, change counts) |
| 02 | [04-05-02. Audit-time-window-and-active-filters.png](./04-05.%20Audit-Log/04-05-02.%20Audit-time-window-and-active-filters.png) | Đang mở popover `Time Window (UTC)` kèm dải Active Filter Chips và nút `Clear all` |
| 03 | [04-05-03. Audit-invalid-uuid-filter-warning.png](./04-05.%20Audit-Log/04-05-03.%20Audit-invalid-uuid-filter-warning.png) | Popover lọc `Agent` nhập chuỗi sai định dạng UUID → hiển thị cảnh báo amber |
| 04 | [04-05-04. Audit-detail-drawer.png](./04-05.%20Audit-Log/04-05-04.%20Audit-detail-drawer.png) | `Audit Detail Drawer` (45%): metadata (`Request ID`, `Trace ID`), `Recorded Changes` 2 cột `Before / After`, và `Redacted JSON Payload` |
| 05 | [04-05-05. Audit-invalid-cursor-400-recovery.png](./04-05.%20Audit-Log/04-05-05.%20Audit-invalid-cursor-400-recovery.png) | Banner phục hồi lỗi `400 INVALID_AUDIT_CURSOR` kèm nút `Reset to First Page` |
| 06 | [04-05-06. Audit-empty-state.png](./04-05.%20Audit-Log/04-05-06.%20Audit-empty-state.png) | Trạng thái rỗng (`No Fleet audit events found`) |
| 07 | [04-05-07. Audit-service-unavailable-503.png](./04-05.%20Audit-Log/04-05-07.%20Audit-service-unavailable-503.png) | Màn hình lỗi `503 FLEET_UNAVAILABLE` trên `/fleet/audit` kèm nút `Retry` |
