# AR-IMMS Grafana Embedded Monitoring Catalog

## 1. Overview & Base URL Resolution

AR-IMMS Infrastructure Monitoring (`/monitoring`, `/monitoring/[rackId]`, `/monitoring/[rackId]/[nodeId]`) embeds panels from **Grafana v13.1.0** (`https://msi.tailfd1840.ts.net`).

### Note on Verbatim Embed `src` vs Normalized URL
When inspecting **Share -> Embed** inside the live Grafana UI, Grafana's server `root_url` is configured as `http://localhost:3000`, so the copied `<iframe>` snippet emits `http://localhost:3000/d-solo/...`.

In the AR-IMMS frontend:
- `src/lib/grafana/index.ts` reads `process.env.GRAFANA_BASE_URL || process.env.NEXT_PUBLIC_GRAFANA_BASE_URL || 'https://msi.tailfd1840.ts.net'` at runtime (`await connection()` from `next/server` in `src/app/(private)/(web-dashboard)/monitoring/layout.tsx` and `src/components/monitoring/grafana-panel.tsx`).
- `src/lib/grafana/build-grafana-url.ts` validates the protocol (`http:` / `https:`) and builds normalized `/d-solo/{dashboardUid}/{dashboardSlug}` URLs with `orgId`, `panelId`, `from`, `to`, optional `refresh`, `theme`, `timezone`, and `var-*` parameters.

---

## 2. Dashboard & Panel Catalog (44 Panels Total)

### Dashboard 1: Container & Docker Workload Telemetry (`arimms-container-docker` / `1998ce7`)
- **Original `/goto` URL:** `https://msi.tailfd1840.ts.net/goto/eg710sc4btvk0c?orgId=default`
- **Normalized Base Path:** `https://msi.tailfd1840.ts.net/d-solo/arimms-container-docker/1998ce7`
- **Default Refresh:** `15s`
- **Variables:** `host=$__all`, `container=$__all`

| Panel ID | Original Grafana Title | UI Display Title | Layout | Scopes | Verbatim Share Embed Pattern |
| --- | --- | --- | --- | --- | --- |
| `panel-1` | Running Containers (Filtered) | Running Containers | `kpi` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-container-docker/1998ce7?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-container=$__all&refresh=15s&panelId=panel-1` |
| `panel-2` | Running Containers per Host | Running Containers per Host | `kpi` | `overview`, `rack` *(omitted on Node)* | `http://localhost:3000/d-solo/arimms-container-docker/1998ce7?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-container=$__all&refresh=15s&panelId=panel-2` |
| `panel-3` | Top Container Memory Limit Utilization (%) | Top Container Memory Limit Utilization (%) | `chart` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-container-docker/1998ce7?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-container=$__all&refresh=15s&panelId=panel-3` |
| `panel-4` | Per-Container CPU Utilization (%) | Per-Container CPU Utilization (%) | `chart` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-container-docker/1998ce7?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-container=$__all&refresh=15s&panelId=panel-4` |
| `panel-5` | Per-Container Memory RSS & Cache (Bytes) | Per-Container Memory RSS & Cache (Bytes) | `chart` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-container-docker/1998ce7?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-container=$__all&refresh=15s&panelId=panel-5` |
| `panel-6` | Container Block I/O Read / Write Rate (Bytes/s) | Container Block I/O Read / Write Rate (Bytes/s) | `chart` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-container-docker/1998ce7?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-container=$__all&refresh=15s&panelId=panel-6` |
| `panel-7` | Container Network Rx / Tx Rate (Bytes/s) | Container Network Rx / Tx Rate (Bytes/s) | `chart` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-container-docker/1998ce7?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-container=$__all&refresh=15s&panelId=panel-7` |

---

### Dashboard 2: Distributed Traces & Service RED Overview (`arimms-traces-service-red` / `52f153d`)
- **Original `/goto` URL:** `https://msi.tailfd1840.ts.net/goto/ag710ry7s6d4wb?orgId=default`
- **Normalized Base Path:** `https://msi.tailfd1840.ts.net/d-solo/arimms-traces-service-red/52f153d`
- **Default Refresh:** `15s`
- **Variables:** `host=$__all`, `service=$__all`

| Panel ID | Original Grafana Title | UI Display Title | Layout | Scopes | Verbatim Share Embed Pattern |
| --- | --- | --- | --- | --- | --- |
| `panel-1` | Active Traced Services | Active Traced Services | `kpi` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-traces-service-red/52f153d?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-service=$__all&refresh=15s&panelId=panel-1` |
| `panel-2` | Total Span Rate (req/s) | Total Span Rate (req/s) | `kpi` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-traces-service-red/52f153d?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-service=$__all&refresh=15s&panelId=panel-2` |
| `panel-3` | Overall Error Rate (%) | Overall Error Rate (%) | `kpi` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-traces-service-red/52f153d?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-service=$__all&refresh=15s&panelId=panel-3` |
| `panel-4` | Global P95 Latency | Global P95 Latency | `kpi` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-traces-service-red/52f153d?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-service=$__all&refresh=15s&panelId=panel-4` |
| `panel-5` | Service Request Rate (RED - Rate) | Service Request Rate (RED - Rate) | `chart` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-traces-service-red/52f153d?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-service=$__all&refresh=15s&panelId=panel-5` |
| `panel-6` | Service Error Rate % (RED - Errors) | Service Error Rate % (RED - Errors) | `chart` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-traces-service-red/52f153d?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-service=$__all&refresh=15s&panelId=panel-6` |
| `panel-7` | Service Latency Percentiles P50 / P95 / P99 (RED - Duration) | Service Latency Percentiles P50 / P95 / P99 (RED - Duration) | `chart` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-traces-service-red/52f153d?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-service=$__all&refresh=15s&panelId=panel-7` |
| `panel-8` | Service Summary & Tempo Trace Explore Links | Service Summary & Tempo Trace Explore Links | `wide` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-traces-service-red/52f153d?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-service=$__all&refresh=15s&panelId=panel-8` |
| `panel-9` | Recent Traces (Tempo TraceQL Search — Click Trace ID for Span Waterfall) | Recent Traces (Tempo TraceQL Search) | `wide` | `overview`, `rack`, `node` | `http://localhost:3000/d-solo/arimms-traces-service-red/52f153d?orgId=1&from=now-1h&to=now&timezone=browser&var-host=$__all&var-service=$__all&refresh=15s&panelId=panel-9` |

---

### Dashboard 3: Host Infrastructure & Hardware Sensors (`arimms-fleet-host-infra` / `37ea3c6`)
- **Original `/goto` URL:** `https://msi.tailfd1840.ts.net/goto/dg710rm95oj5sd?orgId=default`
- **Normalized Base Path:** `https://msi.tailfd1840.ts.net/d-solo/arimms-fleet-host-infra/37ea3c6`
- **Default Refresh:** `15s`
- **Variables:** `os_type=$__all`, `host=$__all`, `interval=$__auto`

*(Note: UI display titles avoid calling `/monitoring` "Fleet" so Infrastructure Monitoring stays clearly distinct from the `/fleet` Agent Management module.)*

| Panel ID | Original Grafana Title | UI Display Title | Section | Layout | Scopes |
| --- | --- | --- | --- | --- | --- |
| `panel-101` | Active Reporting Hosts | Reporting Hosts | Summary KPIs | `kpi` | `overview`, `rack` *(omitted on Node)* |
| `panel-102` | OS Distribution | OS Distribution | Summary KPIs | `kpi` | `overview`, `rack` *(omitted on Node)* |
| `panel-103` | Host Uptime (Max) | Host Uptime (Max) | Summary KPIs | `kpi` | `overview`, `rack`, `node` |
| `panel-104` | Fleet Mean CPU Utilization | Mean Host CPU Utilization | Summary KPIs | `kpi` | `overview`, `rack`, `node` |
| `panel-105` | Fleet Mean RAM Utilization | Mean Host RAM Utilization | Summary KPIs | `kpi` | `overview`, `rack`, `node` |
| `panel-106` | Worst Disk Usage % | Worst Disk Usage % | Summary KPIs | `kpi` | `overview`, `rack`, `node` |
| `panel-201` | CPU Utilization Breakdown by State (%) | CPU Utilization Breakdown by State (%) | Compute & Saturation (USE) | `chart` | `overview`, `rack`, `node` |
| `panel-202` | CPU Load Average & Run-Queue Saturation | CPU Load Average & Run-Queue Saturation | Compute & Saturation (USE) | `chart` | `overview`, `rack`, `node` |
| `panel-203` | Context Switches & Hardware Interrupts / sec | Context Switches & Hardware Interrupts / sec | Compute & Saturation (USE) | `chart` | `overview`, `rack`, `node` |
| `panel-301` | Physical RAM & Swap / Paging Utilization (%) | Physical RAM & Swap / Paging Utilization (%) | Memory & Storage (USE) | `chart` | `overview`, `rack`, `node` |
| `panel-302` | Disk Space Usage by Mount / Volume (%) | Disk Space Usage by Mount / Volume (%) | Memory & Storage (USE) | `chart` | `overview`, `rack`, `node` |
| `panel-303` | Disk Throughput (Read / Write Bytes/s) & IOPS | Disk Throughput (Read / Write Bytes/s) & IOPS | Memory & Storage (USE) | `chart` | `overview`, `rack`, `node` |
| `panel-304` | Disk Queue Saturation (Pending Operations) | Disk Queue Saturation (Pending Operations) | Memory & Storage (USE) | `chart` | `overview`, `rack`, `node` |
| `panel-401` | Network Bandwidth (Rx / Tx Bytes/s) | Network Bandwidth (Rx / Tx Bytes/s) | Network Interfaces (USE) | `chart` | `overview`, `rack`, `node` |
| `panel-402` | Network Packets / sec | Network Packets / sec | Network Interfaces (USE) | `chart` | `overview`, `rack`, `node` |
| `panel-403` | Network Packet Drops & Errors / sec | Network Packet Drops & Errors / sec | Network Interfaces (USE) | `chart` | `overview`, `rack`, `node` |
| `panel-501` | CPU / GPU / System Temperatures (°C) | CPU / GPU / System Temperatures (°C) | Hardware Sensors | `chart` | `overview`, `rack`, `node` |
| `panel-502` | Fan Speeds (RPM) | Fan Speeds (RPM) | Hardware Sensors | `chart` | `overview`, `rack`, `node` |
| `panel-503` | Power Draw (W) & Rail Voltages (V) | Power Draw (W) & Rail Voltages (V) | Hardware Sensors | `chart` | `overview`, `rack`, `node` |

Verbatim Share Embed pattern for Dashboard 3 panels:
`http://localhost:3000/d-solo/arimms-fleet-host-infra/37ea3c6?orgId=1&from=now-1h&to=now&timezone=browser&var-os_type=$__all&var-host=$__all&var-interval=$__auto&refresh=15s&panelId=panel-<ID>`

---

### Dashboard 4: Telemetry Pipeline & Control-Plane Health (`arimms-pipeline-health` / `4b68403`)
- **Original `/goto` URL:** `https://msi.tailfd1840.ts.net/goto/fg710r3ljzcaoc?orgId=default`
- **Normalized Base Path:** `https://msi.tailfd1840.ts.net/d-solo/arimms-pipeline-health/4b68403`
- **Default Refresh:** `5s`
- **Variables:** `interval=$__auto` (global control-plane scope — does not accept `var-host`)
- **Available Scopes:** `overview` (`/monitoring` only; Rack and Node views link out to `/monitoring?tab=pipeline`)

| Panel ID | Original Grafana Title | UI Display Title | Layout | Verbatim Share Embed Pattern |
| --- | --- | --- | --- | --- |
| `panel-1` | OTel Gateway Scrape Status | OTel Gateway Scrape Status | `kpi` | `http://localhost:3000/d-solo/arimms-pipeline-health/4b68403?orgId=1&from=now-1h&to=now&timezone=browser&var-interval=$__auto&refresh=5s&panelId=panel-1` |
| `panel-2` | Metric Point Drop Rate (%) | Metric Point Drop Rate (%) | `kpi` | `http://localhost:3000/d-solo/arimms-pipeline-health/4b68403?orgId=1&from=now-1h&to=now&timezone=browser&var-interval=$__auto&refresh=5s&panelId=panel-2` |
| `panel-3` | Span Drop Rate (%) | Span Drop Rate (%) | `kpi` | `http://localhost:3000/d-solo/arimms-pipeline-health/4b68403?orgId=1&from=now-1h&to=now&timezone=browser&var-interval=$__auto&refresh=5s&panelId=panel-3` |
| `panel-4` | OTel Gateway Memory RSS | OTel Gateway Memory RSS | `kpi` | `http://localhost:3000/d-solo/arimms-pipeline-health/4b68403?orgId=1&from=now-1h&to=now&timezone=browser&var-interval=$__auto&refresh=5s&panelId=panel-4` |
| `panel-5` | Gateway Receiver Throughput — Metric Points (Accepted vs Refused /s) | Gateway Receiver Throughput — Metric Points | `chart` | `http://localhost:3000/d-solo/arimms-pipeline-health/4b68403?orgId=1&from=now-1h&to=now&timezone=browser&var-interval=$__auto&refresh=5s&panelId=panel-5` |
| `panel-6` | Gateway Receiver Throughput — Trace Spans (Accepted vs Refused /s) | Gateway Receiver Throughput — Trace Spans | `chart` | `http://localhost:3000/d-solo/arimms-pipeline-health/4b68403?orgId=1&from=now-1h&to=now&timezone=browser&var-interval=$__auto&refresh=5s&panelId=panel-6` |
| `panel-7` | Exporter Delivery — Prometheus & Tempo (Sent vs Failed /s) | Exporter Delivery — Prometheus & Tempo | `chart` | `http://localhost:3000/d-solo/arimms-pipeline-health/4b68403?orgId=1&from=now-1h&to=now&timezone=browser&var-interval=$__auto&refresh=5s&panelId=panel-7` |
| `panel-8` | Queue Utilization, Batch Size & Collector Memory | Queue Utilization, Batch Size & Collector Memory | `chart` | `http://localhost:3000/d-solo/arimms-pipeline-health/4b68403?orgId=1&from=now-1h&to=now&timezone=browser&var-interval=$__auto&refresh=5s&panelId=panel-8` |
| `panel-9` | Telemetry Gateway Scrape History | Telemetry Gateway Scrape History | `wide` | `http://localhost:3000/d-solo/arimms-pipeline-health/4b68403?orgId=1&from=now-1h&to=now&timezone=browser&var-interval=$__auto&refresh=5s&panelId=panel-9` |

---

## 3. Deduplication & Scope Matrix

| Route / Scope | Host & Hardware | Containers | Traces & Services | Telemetry Pipeline | Total Mounted Across Tabs | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Overview (`/monitoring`) | 19 | 7 | 9 | 9 | **44** (4 tabs) | Full catalog. Only active tab mounts iframes. |
| Rack (`/monitoring/[rackId]`) | 19 | 7 | 9 | *Link → Overview* | **35** (3 tabs) | Excludes global OTel Gateway tab; adds Rack Context Strip with placed nodes. |
| Node (`/monitoring/[rackId]/[nodeId]`) | 17 | 6 | 9 | *Link → Overview* | **32** (3 tabs) | Excludes `panel-101` (`Reporting Hosts`), `panel-102` (`OS Distribution`), and `panel-2` (`Running Containers per Host`), since a single host only has 1 node. |

---

## 4. Backend Telemetry Contract Integration (`asset-graph` `hostname` Binding)

Backend telemetry-host resolution is decoupled into two adapters:
- `src/features/web-dashboard/monitoring/lib/asset-graph-host-matcher.ts` (`matchGraphNodeForAsset`)
- `src/features/web-dashboard/monitoring/lib/monitoring-target-resolver.ts` (`resolveMonitoringBinding`)

On `/monitoring/[rackId]/[nodeId]`:
1. When the caller has `asset:read`, the page queries `GET /api/v1/asset-graph?site_id=...&room_id=...` (quietly suppressing error toasts) and matches the `GraphNode` by `asset_id` (falling back to `agent_id`, preferring `kind === 'NODE'`).
2. When `matchedGraphNode.hostname` is populated, it is passed as `beTelemetryHost` into `resolveMonitoringBinding(...)`, switching `source` to `"be_contract"`, injecting `var-host=<hostname>`, updating the toolbar badge to `Host · <hostname>`, and clearing `fallbackNotice`.
3. When `hostname` is `null`/absent or the caller lacks `asset:read`, `resolveMonitoringBinding` safely falls back to `host: "$__all"` (`source: "default_fallback"`).
4. When `matchedGraphNode.asset_ref` is resolved and the caller has `monitoring:read`, the node context strip also queries firing alerts (`GET /api/v1/monitoring/alerts?asset_ref=...&status=firing`) and surfaces cross-links to `/incidents/alerts`, `/incidents`, and `/incidents/graph`.
5. `mergeGrafanaVariables(tab, binding)` injects `var-host` only into dashboards where `supportsHostVariable` is `true` (`host`, `containers`, `traces`) and keeps `pipeline` global (`interval=$__auto`).
