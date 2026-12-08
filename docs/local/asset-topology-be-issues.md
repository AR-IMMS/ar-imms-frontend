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
| 6 | **NEW:** `model_id` validated as FK without an Asset Model list/read endpoint | **OPEN** | Details below |

---

## 6. [OPEN / MEDIUM] Create/Edit Node `model_id` returns `404 "Asset Model was not found"`, but there is no API to list Asset Models

- **Endpoints:** `POST /api/v1/asset-topology/assets`, `PATCH /api/v1/asset-topology/assets/{asset_id}`
- **Actual behavior:**
  - The OpenAPI `RegisterAssetRequest` and `UpdateAssetRequest` schemas allow passing `model_id` as a `string` (`minLength: 1, maxLength: 128`).
  - When a user enters any free-text string (e.g., `"Dell-R750"`), the backend returns `404 NOT_FOUND`:
    - `request_id`: `966c8b6b-85f0-47a9-b8c7-46f959fbae31`
    ```json
    {
      "type": "about:blank",
      "title": "Not Found",
      "status": 404,
      "detail": "Asset Model was not found",
      "instance": "/api/v1/asset-topology/assets",
      "code": "NOT_FOUND",
      "request_id": "966c8b6b-85f0-47a9-b8c7-46f959fbae31"
    }
    ```
  - Inspection of both the OpenAPI specification and the live backend confirms there is currently **no** endpoint to list Asset Models (`/api/v1/asset-topology/asset-models`, `/api/v1/asset-topology/models`, and `/api/v1/asset-models` all return `404`), preventing the frontend from rendering a dropdown of valid `model_id` values or displaying available catalog items.
- **Expected behavior:**
  - Add a `GET /api/v1/asset-topology/asset-models` endpoint (and/or seed a default list of models) returning a schema like `{ data: [{ id, name, ... }] }` so the frontend can convert the `Model ID` field from a free-text input into a valid selector, **or** provide documentation/guidelines on how to create/assign an Asset Model catalog.

---

### Issue #7 — `GET /api/v1/asset-topology/racks` does not yet support listing retired Racks

- **Status:** OPEN (discovered & verified live on `2026-12-08`)
- **Bug description:**
  - `POST /api/v1/asset-topology/racks/{rack_id}/retire` works as expected (`204`), `RackResponse` in `asset-topology.openapi.yaml` already defines `status: ACTIVE | RETIRED`, and `POST /racks/{id}/unretire` also returns `204`.
  - However, during live verification on `https://ar-imms-ovh-sg-01.tailfd1840.ts.net`:
    - `GET /api/v1/asset-topology/racks` does not return Racks with `status = RETIRED` (`0` retired results).
    - `GET /api/v1/asset-topology/racks?status=RETIRED` returns `400 Bad Request` (and the OpenAPI `listRacks` operation only declares the `search` query parameter).
- **Impact:** The `Retired Racks` section in the sidebar cannot fetch retired Racks from the API (always showing `0`), making it impossible to drag-to-unretire a Rack from the Retired list (currently, a Rack can only be restored if its `RackDetailPanel` is still open before closing the panel).
- **Expected behavior:**
  - Add a `status=ACTIVE|RETIRED` (or `include_retired=true`) query parameter to `GET /api/v1/asset-topology/racks`, consistent with `GET /api/v1/asset-topology/sites/{site_id}/rooms?status=RETIRED`, so the frontend can display retired Racks in the `Retired Racks` tab.

---

### Staging Runtime Note (2026-12-08)

- During a live Playwright E2E test run on the staging environment (`https://ar-imms-ovh-sg-01.tailfd1840.ts.net`), node lifecycle operations routed through the Fleet gate—including `DELETE /api/v1/asset-topology/assets/{asset_id}/placement` and `POST /api/v1/asset-topology/assets/{asset_id}/retire` (along with related transitions)—returned HTTP `503` (`node_lifecycle_pending`) because the downstream **Fleet gate** was unavailable. The frontend handles this as designed by queuing the operations into `GET /api/v1/asset-topology/node-lifecycle-operations` (`Pending Ops`) and displaying a button to open `Pending Ops`.
- All Phase 8 endpoints that do not depend on the Fleet gate (`GET /assets/{id}/qr`, `GET /racks/{id}/qr`, `POST /racks/{id}/retire`, `POST /racks/{id}/unretire`, `DELETE /rooms/{id}`, `POST /rooms/{id}/unretire`, `GET /sites/{id}/rooms?status=RETIRED`) responded normally with `200`/`204` on the live backend.
- **Room ETag / HTTP 304 cache note:** `GET /api/v1/asset-topology/rooms/{room_id}` returns an `ETag: "<layout_revision>"` header (without `Cache-Control: no-store`), whereas `DELETE /rooms/{id}` (retire) and `POST /rooms/{id}/unretire` do not increment or modify `layout_revision`. If the browser caches a `RETIRED` response against the old `ETag` and sends `If-None-Match`, the backend returns `304 Not Modified`, causing the UI to remain stuck in the `RETIRED` state after unretiring. The frontend has mitigated this by setting `cache: 'no-store'` on the topology client; on the backend side, `status` should be included in the `ETag` calculation or `Cache-Control: no-store` should be returned for the GET room endpoint[cite: 1].