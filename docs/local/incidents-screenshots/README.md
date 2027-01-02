# Incidents, Live Alerts, Asset Graph & Maintenance — UI Screenshot Catalog

> **Resolution:** Desktop `1440×900` (Dark Mode Blueprint CAD + Light Mode Parity Checks)  
> **Scope:** Contract-verified UI screens matching `docs/shared` commit `1101a37` (`ADR-0001`, `monitoring-incident-maintenance-v1`, `asset-graph-v1`, `readonly-toolset-v1`).

## 05-01. Incidents Queue (`/incidents`)
- `05-01-01. Incidents-Queue-List.png` — Sticky Operational Triage Strip (`44px`), Live SSE pill, Filter bar, Dense Queue Table
- `05-01-02. Incidents-Queue-Candidates-Filter.png` — Segmented `Candidates` bucket filter (`F3-BR-05`)
- `05-01-03. Incidents-Quick-Triage-Drawer.png` — Slide-over Quick Triage Drawer (context actions, scope, AI SRE summary, contributing alerts)
- `05-01-04. Incidents-Confirm-Candidate-Modal.png` — Confirm & Dispatch Read-Only AI SRE modal
- `05-01-05. Incidents-Override-Severity-Modal.png` — Override Severity modal comparing Derived vs Effective severity (`F3-BR-06`)
- `05-01-06. Incidents-Queue-503-Error.png` — Service Unavailable (`503`) error state with explicit detail & Retry
- `05-01-07. Incidents-Queue-Light-Mode.png` — Light theme contrast & layout parity

## 05-02. Incident War Room (`/incidents/[incidentId]`)
- `05-02-01. War-Room-Overview-AI-SRE.png` — Asymmetric 2-column War Room: 7-stage Stepper, Clinical `READ-ONLY PROVENANCE`, Guardrail Budget (`tool_calls/12`, `wall_clock/60s`, tokens), `>90s` Staleness Warning (`F3-BR-01`) above Hypotheses, Advisory Checklist Draft, and Sticky Context Rail
- `05-02-02. War-Room-Alerts-Tab.png` — Correlated Normalized Alerts tab with expanded Grafana labels & copyable fingerprint
- `05-02-03. War-Room-Blast-Radius-Tab.png` — Pure SVG Hop-Ring Blueprint Graph (`declared` solid vs `observed` dashed) + Impacted Nodes Table
- `05-02-04. War-Room-Maintenance-Tab.png` — Embedded Maintenance Activities tab & checklist runner inside War Room
- `05-02-05. War-Room-Prepare-Ticket-Draft-Modal.png` — Prepare Flow 04 Ticket Draft modal (`F3-BR-09`)
- `05-02-06. War-Room-Reviewed-Ticket-Draft-Ready.png` — Reviewed Draft card (`draft_id` + `revision`) ready for Ticket promotion
- `05-02-07. War-Room-Resolve-Incident-Modal.png` — `VERIFYING` incident with `Recovery Observed` badge & Resolve confirmation modal (`BR-11`)
- `05-02-08. War-Room-Light-Mode.png` — Light theme parity verification on War Room

## 05-03. Live Alerts (`/incidents/alerts`)
- `05-03-01. Live-Alerts-All.png` — Global Normalized Alerts table with Firing/Unresolved counters & availability caveat
- `05-03-02. Live-Alerts-Unresolved-Expanded.png` — `Unresolved Asset Links Only` filter (`F3-BR-02`) + expanded label/fingerprint drawer

## 05-04. Asset Graph (`/incidents/graph`)
- `05-04-01. Asset-Graph-Explorer.png` — Versioned Asset Dependency Graph snapshot (`site_id`, `room_id`, Point-in-Time `Local → UTC`, Blast Radius & Edges table)
- `05-04-02. Asset-Graph-Declare-Relation-Modal.png` — Declare `depends_on | powered_by | cooled_by` relation modal

## 05-05. Maintenance & Cross-Flow Links (`/maintenance`, `/tickets/[ticketId]`)
- `05-05-01. Maintenance-Workbench-List.png` — Standalone `/maintenance` workbench list & filters
- `05-05-02. Maintenance-Execution-Drawer.png` — Slide-over Execution Drawer with inline `IN_PROGRESS` step recording (`DONE | SKIPPED | FAILED`)
- `05-05-03. Maintenance-Create-From-AI-Draft-Modal.png` — Create Maintenance Activity pre-populated from AI Checklist Draft (`BR-04` advisory banner)
- `05-05-04. Maintenance-Complete-Outcome-Modal.png` — Complete Maintenance Activity modal with `outcome` choices & `BR-08 / BR-11` non-auto-resolve notice
- `05-05-05. Ticket-Detail-Cross-Link.png` — Flow 04 Ticket Detail displaying clickable Incident & Maintenance links
