# Backend Issues & Contract Drift Report — Asset & Topology API

- **Environment probed:** `https://ar-imms-ovh-sg-01.tailfd1840.ts.net`
- **Reference contract:** [`docs/shared/contracts/openapi/asset-topology.openapi.yaml`](../shared/contracts/openapi/asset-topology.openapi.yaml)
- **Last verified:** 2026-12-08

---

## Status Summary

| # | Issue | Status | Notes |
|---|---|---|---|
| 1 | `PATCH /racks/{id}/location` returned `404` for unplaced Rack | **RESOLVED** (2026-12-08) | Live call returned `200 OK` |
| 2 | `GET /qr/{value}` returned camelCase fields | **RESOLVED** (2026-12-08) | Live call returned OpenAPI `snake_case` + `status` |
| 3 | Missing `GET /assets/{id}/qr` & `GET /racks/{id}/qr` | **RESOLVED** (2026-12-08) | OpenAPI + live endpoints return `200 OK` / `404` |
| 4 | Missing Retired Rooms list filter | **RESOLVED** (2026-12-08) | `GET /sites/{site_id}/rooms?status=RETIRED` returns `200 OK` |
| 5 | `GET /node-lifecycle-operations` returned `500` | **RESOLVED** (2026-12-08) | Live call returned `200 OK` |
| 6 | `model_id` validated as FK without an Asset Model list/read endpoint | **RESOLVED** (2026-12-08, `cfdd2d7`) | `GET /asset-models` live `200 OK` (`[]` until catalog seeded) |
| 7 | `GET /racks` excluded retired Racks & rejected `?status=RETIRED` | **RESOLVED** (2026-12-08, `cfdd2d7`) | `GET /racks?status=RETIRED` live `200 OK` |
| — | Room `GET` HTTP 304 cache with unchanged `ETag` across retire/unretire | **RESOLVED** (2026-12-08, `cfdd2d7`) | OpenAPI + BE emit `Cache-Control: no-store` on `/rooms/{id}` & `/map` |

---

## 6. [RESOLVED — `cfdd2d7`] Create/Edit Node `model_id` & `GET /asset-models`

- **Cập nhật (`2026-12-08`, commit `cfdd2d7`):** BE đã bổ sung `GET /api/v1/asset-topology/asset-models?asset_type=NODE` (`listAssetModels`, đã kiểm chứng live trả `200 OK`, trả `[]` khi chưa seed catalog). FE đã chuyển field `Model ID` sang `AssetModelSelect` (`<select>` kèm `None (unassigned)` khi catalog trống).

---

## 7. [RESOLVED — `cfdd2d7`] `GET /api/v1/asset-topology/racks?status=RETIRED`

- **Cập nhật (`2026-12-08`, commit `cfdd2d7`):** `GET /api/v1/asset-topology/racks` đã hỗ trợ query parameter `status=ACTIVE|RETIRED` (mặc định `ACTIVE`, đã kiểm chứng live `?status=RETIRED` trả `200 OK` kèm các rack đã retire). FE đã kết nối `useRackListQuery({ status: 'RETIRED' })` vào mục `Retired Racks` và cho phép drag-to-unretire Rack vào grid cell.

---

### Staging Runtime Note (2026-12-08)

- Trong lần chạy Playwright E2E live trên môi trường staging (`https://ar-imms-ovh-sg-01.tailfd1840.ts.net`), các thao tác node lifecycle qua Fleet gate gồm `DELETE /api/v1/asset-topology/assets/{asset_id}/placement` và `POST /api/v1/asset-topology/assets/{asset_id}/retire` (và các transition liên quan) trả về HTTP `503` (`node_lifecycle_pending`) do downstream **Fleet gate** đang không khả dụng; FE xử lý đúng theo thiết kế bằng cách đưa thao tác vào hàng đợi `GET /api/v1/asset-topology/node-lifecycle-operations` (`Pending Ops`) và hiển thị nút mở `Pending Ops`.
- Toàn bộ nhóm endpoint còn lại (`GET /asset-models`, `GET /racks?status=RETIRED`, `GET /assets/{id}/qr`, `GET /racks/{id}/qr`, `POST /racks/{id}/retire`, `POST /racks/{id}/unretire`, `DELETE /rooms/{id}`, `POST /rooms/{id}/unretire`, `GET /sites/{id}/rooms?status=RETIRED`, và `Cache-Control: no-store` trên Room reads) hoạt động bình thường trên live BE (`200`/`204`).
