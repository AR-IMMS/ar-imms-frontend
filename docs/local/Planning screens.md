Tôi muốn thực hiện UI cho chức năng tiếp theo "Fleet Managemnent". Đây là file đề xuất layout chi tiết theo từng màn hình.



Note:

\- Các component có thể tái sử dụng (`DetailSection`, `Stat`, `CopyableUserId`, `ModalLayout`, `CursorPagination`, vâng vâng) để giữ đồng nhất với Monitoring và Assets.

\- Đây cũng chỉ là một chức năng trong hệ thống, tương tự User và Asset Management, nên vẫn dung chung layout hiện có. Tuy nhiên, function Fleet Management này có các sub-function nhỏ nữa, nên tôi muốn bạn hãy bổ sung them các  sub-nav (cũng thuộc Fleet Managemnent) vào sidebar. Khi user select vào Fleet Management thì các sub-nav cho các sub-function mới expand ra chẳng hạn.

\- Header trang cũng sẽ tương tự như trang Asset (bao gồm title và actions)

\- Trạng thái dữ liệu: mỗi list có skeleton, empty state, error state với nút Retry.



\---



\## 1. Agent Inventory \& Agent Detail



\### 1.1. Fleet Inventory



Thành phần cụ thể:

\- \*\*Layout:\*\* Top KPI Summary Strip (4 cards) + Filter Toolbar + Full-Width Data Table.

\- \*\*Top KPI Cards:\*\* Total Enrolled Agents, Session Status Breakdown, Config Sync Health (`In-Sync` vs `Out-of-Sync / Drift`), and Ownership Distribution (`POLICY` vs `DEPLOYMENT` vs `MANUAL`).

\- \*\*Filter \& Search Toolbar (tương tự pattern của `user-list-filters`): hãy tận dụng hết các loại filter mà BE cung cấp

\- \*\*Bảng\*\*:

&#x20; - Agent: tên + `CopyableUserId` cho agent ID + clickable `Mapped Node ID` (cross-links to Node Monitoring)

&#x20; - Host: hostname + primary IP.

&#x20; - Status: chip có dot dùng pattern `StatusChip` (`Online` / `Offline`) + `Last Heartbeat`.

&#x20; - Version: Supervisor version + Collector version (font mono).

&#x20; - Config state: badge theo state chính (`APPLIED` / `PENDING` / `FAILED` / `DRIFTED`).

&#x20; - \*Ownership Tag (`managed\_by`):\* Display `MANUAL`, `DEPLOYMENT`, or `POLICY` along with `owner\_id`, plus an `OVERRIDDEN` or `CONFLICT` alert badge when applicable.

\- \*\*Hành vi\*\*: click row mở agent detail panel; checkbox để chọn nhiều (chuẩn bị cho G04).

\- \*\*Phân trang\*\*: tương tự user-list-view.

\- \*\*Empty state\*\*: "Chưa có agent nào" + nút "Enroll agent" (trên header)

\- \*\*Realtime Data\*\*.





\### 1.2. Agent Detail Panel (G02) (Tương tự detail panel trong asset management nhưng width là 45%)



\- \*\*Header:\*\* Agent identity, mapped physical node, and emergency action buttons (\*\*`\[↻ Remote Restart]`\*\* and \*\*`\[↶ Rollback Revision]`\*\* (mở dialog), \*\*`\[+ Assign revision]`\*\* (mở dialog), all requiring confirmation modals).

\- \*\*Tab 1 — Overview (G02-P01/P02): (nếu BE trả, còn nếu không thì có thể thay thành các data tương ứng)

&#x20; - `Stat`: Connection, Config state, Uptime.

&#x20; - `DetailSection` "Identity": hostname, OS, arch, primary IP, MAC...

&#x20; - `DetailSection` "Runtime": Supervisor version, Collector version, CPU cores, memory...

&#x20; - `DetailSection` "Session": session ID, connected at, last heartbeat, lease expiry...

&#x20; - Categorized list of `AvailableComponents` (Receivers, Processors, Exporters, Extensions) supported by the agent's OCB binary, version, compatibility validation status (`CheckCompatibility`)...

\- \*\*Tab 2 — Config State \& Diff (G02-P03–P06):\*\*

&#x20; - 4-step async progress stepper (`Desired` -> `Received` -> `Applied` -> `Effective`)  with timestamps and Có badge đồng bộ / lệch...

&#x20; - a current Assignment YAML Viewer. Button \*\*`\[Preview Change]`\*\* (G05 - Live Preview (API) — P2) -> sẽ mở modal với các thông tin:

&#x20;   - Banner cảnh báo ở đầu: không gửi ra production.

&#x20;   - Thời điểm snapshot + nút refresh + ghi rõ giới hạn bounded.

&#x20;   - Hai cột JSON (BEFORE/AFTER), có highlight diff, cuộn đồng bộ.

&#x20;   - Summary đếm thay đổi: thêm, sửa, bỏ.

&#x20;   - Trạng thái: loading, "Snapshot quá lớn, đã cắt bớt" khi bounded.

&#x20; - Assignment History table (nếu có ID thì cung cấp `CopyableUserId`) with one-click \*\*`\[Rollback to this Revision]`\*\* buttons, requiring confirmation modals.

\- \*\*Tab 3 — Live Diagnostics \& Redacted Logs (G06):\*\* 

&#x20; - \*\*Activity\*\* (nếu BE có cung cấp): Timeline theo thời gian đảo ngược: event (Assigned, Sent, Applied, Failed, Rolled back), actor, revision, message. Filter theo loại event.

&#x20; - \*\*Component health table\*\*: status chip (Healthy / Degraded / Failing / Unknown), số lỗi trong 1h, lỗi gần nhất (ellipsis + tooltip).

&#x20; - \*\*Error log\*\*: viewer dạng monospace, filter theo component và time range, banner ghi rõ bounded và đã redact.

\- \*\*Dialog Assign revision\*\* (`ModalLayout`, 2 cột)

\- \*\*Dialog Rollback\*\*

&#x20; - Danh sách revision (bảng: revision, assigned at, assigned by, kết quả), chọn 1 dòng.

&#x20; - Không có tùy chọn sửa revision.

&#x20; - Xác nhận dialog `amber`.



\---



\## 2. Enrollment Agent - `/fleet/enrollment`



Thành phần cụ thể:

\- \*\*Enroll Agent\*\* Modal: Layout 2 cột trong `ModalLayout`:

&#x20; - \*\*Form tạo token\*\*: tên, TTL (select), tags mặc định gán cho agent khi enroll, số lần dùng tối đa.

&#x20; - \*\*Khu vực kết quả\*\*: textarea readonly + nút Copy, khối lệnh cài đặt có copy.

&#x20; - \*\*Cảnh báo\*\*: token chỉ hiển thị một lần.

\- \*\*Bảng token đang hoạt động\*\*: tên, tạo lúc, hết hạn, số lần đã dùng, trạng thái (Active/Expired/Revoked), nút Revoke.



\---



\## 3. CONFIGURATION LIBRARY \& VISUAL COMPOSER (G02, G03) - `/fleet/configurations`



\### 3.1. Revision library



Thành phần cụ thể:

\- Trên header (vẫn tương tự các header của hệ thống title + actions): button "New from YAML" (mở editor) và button "Visual Composer" (mở editor)

\- Bảng: name, SHA-256 rút gọn (copy), validation badge, "Used by" (số agent), created by, created at, action menu (View, Clone thành revision mới, Assign hàng loạt (chuyển sang G04)).



\### 3.2. Revision Detail Panel (Tương tự detail panel trong asset management nhưng width là 45%)



\- \*\*Header:\*\* Revision identity, action buttons (button "Clone to Edit" (mở editor) và button "Deploy Revision")

\- \*\*Tab Overview\*\*:

&#x20; - `Stat`(nếu có data tương ứng).

&#x20; - `DetailSection` "Revision Identity": data tương ứng, description...

&#x20; - List Used by: bảng agent đang chạy revision này, có state từng agent (link với agents detail panel)

\- \*\*Tab YAML\*\*:

&#x20; - Code viewer read-only, có số dòng, nút Copy, nút Download.

&#x20; - danh sách lỗi/cảnh báo, mỗi item có `field path` + line number, click để nhảy tới dòng trong viewer

\- Không có nút Save/Edit. Chỉnh sửa chỉ qua Clone.



\#### 3.3. Dual-Mode Config Composer (G03) - editor cho "Visual Composer" (Dùng modal)



\- \*\*Layout:\*\* Top Toolbar + 3-Column Builder (25% Component Catalog / 45% Editor workspace / 30% YAML preview + Validation Diagnostics).

&#x20; - \*\*Catalog (trái)\*\*: search, nhóm Receivers / Processors / Exporters (lấy từ API catalog G03), mỗi item có mô tả ngắn và nút "Add"vào workspace.

&#x20; - \*\*Workspace \& Secret Safety (giữa)\*\*: 2 mode - user có thể switch qua lại

&#x20;   - Mode 1 (Canvas): node theo kiểu source → processor → destination, nối bằng edge. Click node để expand "Node properties" (Ngay trong node) với form sinh từ JSON Schema của component.

&#x20;   - Mode 2 (visual form workspace (JSON schema)): form theo từng pipeline (accordion: Receivers / Processors / Exporters, mỗi mục là danh sách có thêm/xóa)

&#x20; - \*\*YAML preview (phải)\*\*: read-only, cập nhật realtime khi compile JSON → YAML. Có nút copy. Trong cùng cột, bên dưới preview có panel Validation Diagnostics (danh sách lỗi theo dòng, click để nhảy)

&#x20; - \*\*Top Toolbar\*\*:

&#x20;   - Revision Name, description

&#x20;   - \*Integration Templates:\* Copy-on-Create starter templates (e.g., Docker Host Metrics, Linux System Telemetry).

&#x20;   - nút Validate (triggering backend `ar-imms-otelcol validate` check), nút Save as revision (remains disabled until validation passes hoặc có thay đổi sau lần validate cuối), nút Switch to Raw YAML (One-Way Mode -> triggers a clear warning dialog)

&#x20;   - \*\*Lỗi validate\*\*: gắn badge đỏ trên node/field tương ứng.



\### 3.4. "New form YAML" - Raw YAML editor \& Secret Safety (Dùng modal) (Trunk G02)



\- Toolbar: name, description, nút Validate, nút Save (disable khi chưa validate pass hoặc có thay đổi sau lần validate cuối).

\- Editor trái: syntax highlight YAML, gutter lỗi, search.

\- Panel phải: danh sách lỗi theo dòng, click để nhảy.

\- Cảnh báo secret: nếu phát hiện giá trị trông như password/token plain text, hiển thị gợi ý dùng `${env:VAR}`.



\---



\## 4. BULK FLEET DEPLOYMENTS (G04) - `/fleet/deployments`



\### 4.1. Danh sách deployment



\- \*\*Deployments List:\*\* name, revision, số target, progress bar (applied / total), status chip, created by, created at.

\- Status values: Running, Completed, Partially failed, Cancelled.

\- Click row sang detail.



\### 4.2. Deployment detail



\- \*\*Stat bar \& Progress bar tổng\*\*: Applied, In progress, Pending (offline), Failed, Skipped.

\- \*\*Filter\*\* theo state; search theo agent.

\- \*\*Bảng per-target\*\*: agent (link sang detail), state chip (enum rõ ràng: PENDING\_OFFLINE, IN\_PROGRESS, APPLIED, FAILED, ROLLED\_BACK, SKIPPED), last updated, error code (copy được), action.

\- \*\*Action per-row\*\*: Retry (khi Failed), Rollback target (khi Applied hoặc Failed).

\- \*\*Không có\*\* nút cancel/canary/schedule ở Trunk (BRANCH deferred), không để chỗ trống.



\### 4.3. New Deployment Wizard Modal \& Pre-Flight Conflict Check:



\*\*Bước 1 — Revision\*\*

\- Deployment name

\- Bảng chọn một revision (chỉ Valid), có search. Hiển thị SHA, số agent đang dùng.

\- Panel phụ: YAML preview của revision được chọn.



\*\*Bước 2 — Targets\*\*

\- Filter: tag (env, role…), version Supervisor/Collector, Config state.

\- Checkbox "Chọn tất cả theo filter" + hiển thị "Đã chọn N agent".

\- Bảng agent được chọn: hostname, status, version, tag. Cảnh báo "Danh sách được chốt khi bắt đầu" (ghi rõ để người dùng hiểu không tự cập nhật).



\*\*Bước 3 — Preflight\*\* (quan trọng)

\- Stat bar: Tổng · Sẽ apply · Incompatible · Managed MANUAL · Managed POLICY/DEPLOYMENT khác · Offline (pending).

\- Bảng per-agent với cột: Agent, Compatible (✔/✖ + lý do), Managed by, Current revision, Online (✔/Offline), Action (Include / Skip).

\- Mặc định: incompatible và managed by POLICY/MANUAL bị Skip; người dùng có thể bật Include cho MANUAL sau khi xác nhận.

\- Filter nhanh: "Chỉ hiện lỗi", "Chỉ hiện offline".



\*\*Bước 4 — Confirm\*\*

\- Tóm tắt: revision, số agent sẽ apply, số bị skip (kèm lý do), số offline sẽ pending.

\- Nếu có agent bị ghi đè (MANUAL được include): tone `red`, yêu cầu gõ tên deployment để xác nhận (pattern `TicketConfirmDialog` mở rộng).

\- Nút "Start deployment" + ghi chú "Sẽ ghi audit".



\---



\## 5. Policies - `/fleet/policies`



\### 5.1. Danh sách policy



\- Bảng: name, selector (chip), revision đích, số agent matched, số agent CONFLICT (đỏ khi > 0, click để lọc).

\- Row action: Edit, Disable, View matched agents.



\### 5.2. Tạo/Edit policy (Modal)



Form 2 cột:

\- \*\*Trái (form)\*\*: name, selector builder (chọn tag key, operator equals/in, value), revision đích (chỉ Valid).

\- \*\*Phải (preview)\*\*: "Khớp hiện tại: 96 agent · Agent mới sẽ tự khớp · Conflict với policy: db-logs (4 agent)" kèm danh sách mẫu 10 agent.

\- Cảnh báo amber nếu selector trùng với policy khác có revision khác.

\- Nút Save disable khi có conflict chưa giải quyết (theo quy tắc fail-safe).



\### 5.3. Drift \& Conflict view



\- Trong `/fleet/agents`: filter "Drifted" và "Conflict".

\- Trong Agent detail, Configuration tab: banner amber "Policy `prod-metrics` yêu cầu rev v3, agent đang chạy rev v2" kèm nút Reconcile.

\- Nếu agent đang MANUAL: banner xám "Override thủ công bởi alice — policy đang bị tạm ngưng" kèm nút "Trả quyền cho policy".


(có thể tham khảo:

\- \*\*Layout:\*\* Top Conflict Alert Banner + Split View (60% Policy Rules Table / 40% Policy Inspector \& Drift Panel).

\- \*\*Conflict Alert Banner:\*\* Appears dynamically when any agent matches two policies demanding different revisions (Fail-safe state: `CONFLICT`), offering a 1-click filter to isolate conflicted agents.

\- \*\*Policy Rules Table:\*\* Displays Policy Name, Selector tags (e.g., `site=HCMC, rack=R01`), Target `Revision SHA-256`, active toggle, and compliance breakdown (`Matched`, `In-Sync`, `Overridden`, `Conflict`).

\- \*\*Policy Inspector (Right):\*\* Lists matched agents and highlights exceptions: `OVERRIDDEN` (locked by `MANUAL`, includes \*\*`\[Release Override]`\*\* button) and `CONFLICT` (displays the exact competing policies so the admin can adjust selectors).

)


\---



\## 6. Governance



\### 6.1. `/settings/audit` — Audit log



\- Bảng: time, actor, action, target (link), revision, result (chip + error code).

\- Click row mở drawer chi tiết: payload đã redact, request ID, trace ID.

\- Export CSV là BRANCH (deferred), Trunk có thể để nút disabled kèm tooltip.



\### 6.2. Scoped RBAC — mở rộng `user-detail-panel`



Không tạo trang mới. Thêm `DetailSection` "Fleet access" vào panel user hiện có:



\- Mỗi permission là một row, cột Scope là selector đơn giản (All / tag).

\- Phần này chỉ hiện khi user có `user:grant`.



