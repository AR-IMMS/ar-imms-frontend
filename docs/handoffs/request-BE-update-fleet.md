# Đề xuất cập nhật Backend — Fleet Management (Invitations, Re-enroll CLI & Revocation Sync)

- **Ngày tạo:** 2026-12-23
- **Tài liệu tham chiếu:**
  - `docs/shared/contracts/public-api/fleet-management-v1.openapi.yaml`
  - `docs/shared/guides/web-frontend/03-fleet-and-config.md`
  - `docs/shared/contracts/internal/fleet-events-and-grpc/enrollment-event-v2.md`
- **Bối cảnh:** Trong quá trình kiểm thử và tối ưu UX luồng **Revoke → Re-enroll** và **Enroll** trên Web Dashboard, FE đã xử lý tạm thời các giới hạn hiện tại (auto-polling sau revoke, quản lý lịch sử invitation in-memory, tự đánh dấu `EXPIRED` ở client, tách tab CLI hardcode). Dưới đây là **3 hạng mục đề xuất BE bổ sung** để đảm bảo tính đúng đắn, đồng nhất giữa nhiều operator và không mất trạng thái khi reload trang.

---

## 1. Bổ sung API đọc Invitation (`GET`) và chặn tạo trùng `PENDING` trên server

### Vấn đề hiện tại
- `fleet-management-v1.openapi.yaml` hiện chỉ có:
  - `POST /api/v1/fleet/invitations` (tạo hoặc replay theo `Idempotency-Key`)
  - `DELETE /api/v1/fleet/invitations/{invitationId}` (hủy invitation)
- Chưa có endpoint `GET` để FE đọc lịch sử / trạng thái thật của invitation từ server.
- Hậu quả:
  - Reload trang (F5) hoặc mở trên tab/trình duyệt khác sẽ mất toàn bộ lịch sử phiên (hiện chỉ lưu in-memory trong Zustand).
  - FE không biết được khi nào token đã được Agent đổi thành công (`REDEEMED`) hoặc bị operator khác hủy (`CANCELLED`), nên chỉ có thể suy đoán `EXPIRED` theo đồng hồ client (`expires_at`).
  - Hai operator (hoặc cùng 1 operator mở 2 tab) vẫn có thể tạo nhiều token `PENDING` song song cho cùng 1 `node_id` / `target_agent_id` nếu dùng `Idempotency-Key` khác nhau.

### Đề xuất thay đổi API

#### 1.1 `GET /api/v1/fleet/invitations`
- **Permission:** `fleet:read`
- **Query params:**
  - `node_id` (`string`, UUID, optional)
  - `target_agent_id` (`string`, canonical lowercase UUID, optional)
  - `status` (`PENDING | REDEEMED | CANCELLED | EXPIRED`, optional)
  - `cursor` (`string`, optional)
  - `limit` (`integer`, 1..50, default 20, optional)
- **Response `200 OK` (standard Core envelope):**
  ```json
  {
    "data": [
      {
        "invitation_id": "inv_01J...",
        "node_id": "78edd1ee-791e-4d5f-9595-1fe52c986f41",
        "target_agent_id": "53f483f1-41e8-478f-97b5-2a408dddeaa7",
        "status": "PENDING",
        "created_at": "2026-12-23T11:20:00.000Z",
        "expires_at": "2026-12-23T11:30:00.000Z",
        "redeemed_at": null,
        "cancelled_at": null,
        "created_by": "user-uuid-or-email"
      }
    ],
    "meta": { "request_id": "..." },
    "pagination": { "type": "cursor", "next_cursor": null }
  }
  ```
- **Lưu ý bảo mật:** Không trả raw `invitation_token` trong endpoint list (hoặc chỉ trả trên `POST /invitations` creation/pending replay như hiện tại).

#### 1.2 `GET /api/v1/fleet/invitations/{invitationId}`
- **Permission:** `fleet:read`
- **Response `200 OK`:** Trả 1 record invitation như schema trên để FE đồng bộ trạng thái thật (`PENDING | REDEEMED | CANCELLED | EXPIRED | UNKNOWN`).

#### 1.3 Chặn tạo trùng `PENDING` trong `POST /api/v1/fleet/invitations`
- Khi nhận `POST /api/v1/fleet/invitations` với `Idempotency-Key` mới:
  - Nếu đã tồn tại invitation `status = PENDING` và chưa hết hạn (`expires_at > now`) cho cùng `node_id` (và cùng `target_agent_id` nếu là targeted re-enroll), trả **`409 Conflict`** (RFC 9457 `application/problem+json`):
    ```json
    {
      "type": "about:blank",
      "title": "Conflict",
      "status": 409,
      "code": "ACTIVE_INVITATION_EXISTS",
      "detail": "An active pending invitation already exists for this node/agent. Cancel it before generating a new one.",
      "existing_invitation_id": "inv_01J...",
      "expires_at": "2026-12-23T11:30:00.000Z"
    }
    ```
  - Giữ nguyên hành vi idempotent replay khi gửi đúng `Idempotency-Key` cũ.
  - Đồng thời đảm bảo backend trả `status: "EXPIRED"` (dựa theo clock server) ngay khi `expires_at <= now`.

---

## 2. Cung cấp Command Line / Bootstrap chuẩn cho luồng Re-enroll (tách bạch với fresh install)

### Vấn đề hiện tại
- `POST /api/v1/fleet/invitations` hiện chỉ trả `{ invitation_id, node_id, status, expires_at, invitation_token }` — **không có command line**.
- BE có 2 endpoint bootstrap public cho **cài mới**:
  - `GET /api/v1/fleet/bootstrap/install.sh`
  - `GET /api/v1/fleet/bootstrap/install.ps1`
- FE hiện **không biết** `FLEET_BOOTSTRAP_PUBLIC_ORIGIN` (ví dụ Tailscale host `:28081`) và đang phải hardcode flags CLI cho re-enroll (`agentctl enroll --re-enroll`), dễ lệch khi `telemetry-agent` / `agentctl` đổi cú pháp hoặc thêm flag mới (`--fleet-origin`, `--fleet-ca-file`, `--provision-supervisor`...).

### Đề xuất thay đổi API (chọn 1 trong 2 phương án)

#### Phương án A (Khuyến nghị): Trả thêm object `commands` trong response của `POST /api/v1/fleet/invitations`
- Giữ nguyên nguyên tắc bảo mật: **không** nhúng raw token vào URL query string; sử dụng biến môi trường `AR_IMMS_FLEET_INVITATION_TOKEN` (hoặc placeholder `<INVITATION_TOKEN>` để FE chèn local).
  ```json
  {
    "invitation_id": "inv_01J...",
    "node_id": "78edd1ee-791e-4d5f-9595-1fe52c986f41",
    "status": "PENDING",
    "expires_at": "2026-12-23T11:30:00.000Z",
    "invitation_token": "<secret>",
    "commands": {
      "install": {
        "linux": "export AR_IMMS_FLEET_INVITATION_TOKEN=\"<INVITATION_TOKEN>\"\ncurl -fsSL \"https://<core-host>/api/v1/fleet/bootstrap/install.sh\" | sudo -E bash",
        "windows": "$env:AR_IMMS_FLEET_INVITATION_TOKEN = \"<INVITATION_TOKEN>\"\nirm \"https://<core-host>/api/v1/fleet/bootstrap/install.ps1\" | iex"
      },
      "re_enroll": {
        "linux": "export AR_IMMS_FLEET_INVITATION_TOKEN=\"<INVITATION_TOKEN>\"\nsudo -E agentctl enroll --re-enroll --fleet-origin \"https://<fleet-host>:28081\" --provision-supervisor",
        "windows": "$env:AR_IMMS_FLEET_INVITATION_TOKEN = \"<INVITATION_TOKEN>\"\nagentctl.exe enroll --re-enroll --fleet-origin \"https://<fleet-host>:28081\" --provision-supervisor",
        "interactive": "agentctl enroll"
      }
    }
  }
  ```

#### Phương án B: Bổ sung 2 bootstrap endpoint riêng cho re-enroll
- `GET /api/v1/fleet/bootstrap/reenroll.sh` (`text/x-shellscript; charset=utf-8`, `Cache-Control: no-store`)
- `GET /api/v1/fleet/bootstrap/reenroll.ps1` (`text/plain; charset=utf-8`, `Cache-Control: no-store`)
- Hai script này đọc `AR_IMMS_FLEET_INVITATION_TOKEN`, tự dò CA/state hiện có trên host và gọi `agentctl enroll --re-enroll --provision-supervisor` tương tự `install.sh` / `install.ps1`.

---

## 3. Cải thiện độ trễ / hợp đồng đồng bộ trạng thái ngay sau `POST /api/v1/fleet/asset-associations/{associationId}/unlink`

### Vấn đề hiện tại
- `POST /api/v1/fleet/asset-associations/{associationId}/unlink` cập nhật `association_status = REVOKED` và xóa `Asset.agent_id` đồng bộ trong MongoDB của `core-backend`, ghi outbox event `fleet.agent.revoked`, rồi trả **`204 No Content`** ngay lập tức.
- Trong khi đó, `trust_status` và phiên OpAMP WebSocket (`runtime.live`) chỉ được cập nhật sau khi NATS JetStream đẩy sự kiện sang `fleet-manager` và `RevocationConsumer` xử lý xong.
- Kết quả thực tế: ngay sau khi revoke, UI hiển thị trạng thái lệch nhịp:
  - `Association Status`: `REVOKED`
  - `Agent Status (trust_status)`: vẫn `ACTIVE`
  - `Connection Status (runtime.live)`: vẫn `ONLINE`
- Điều này khiến người dùng nhầm tưởng revoke chưa ngắt kết nối hoặc không thể re-enroll ngay (FE đã tạm bổ sung auto-poll mỗi 2s tối đa 30s và khóa tạm nút `Re-enroll` với nhãn `Syncing revoke…`).

### Đề xuất thay đổi
- **Phương án 1 (Khuyến nghị):** Sau khi commit local MongoDB transaction + ghi outbox event, `core-backend` thực hiện gọi **best-effort synchronous gRPC `FleetService/RevokeAgent`** (timeout ngắn 2–3s) trước khi trả response; giữ NATS outbox làm cơ chế đảm bảo durable retry nếu lời gọi gRPC gặp lỗi tạm thời. Nhờ vậy đa số trường hợp `GET /agents/{id}` và `GET /agents/{id}/runtime` sẽ trả `trust_status = REVOKED` và `live = false` ngay lập tức.
- **Phương án 2:** Nếu giữ hoàn toàn async qua NATS, trả **`202 Accepted`** (thay vì `204`) hoặc bổ sung header / trường trạng thái propagation (ví dụ `revocation_sync_status: "PENDING" | "SYNCED"`) và ghi rõ SLA propagation trong OpenAPI + `03-fleet-and-config.md`.
