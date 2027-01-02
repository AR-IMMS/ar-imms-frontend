'use client';

import { AlertTriangle, Bell, Cpu, Layers } from 'lucide-react';
import { DetailSection } from '@/components/common/detail-section';
import type { IncidentDetail } from '@/types/incident';
import {
  extractUnlinkedHostFromTitle,
  resolveAssetDisplayName,
  type AssetNameMap,
} from '../../lib/incident-asset-display';
import {
  formatConfidencePercent,
  formatUtcTimestamp,
} from '../../lib/incident-formatters';
import {
  AlertStatusBadge,
  IncidentAssetPill,
  IncidentRackPill,
  InvestigationReportStatusBadge,
  InvestigationRunStatusBadge,
  LinkStatusBadge,
} from '../shared/incident-badges';

export function IncidentQuickDrawerBody({
  detail,
  assetNameMap = {},
}: {
  detail: IncidentDetail;
  assetNameMap?: AssetNameMap;
}) {
  const latestReport = detail.investigations.at(-1) ?? null;
  const latestRun =
    [...(detail.investigation_runs ?? [])].sort((a, b) =>
      b.requested_at.localeCompare(a.requested_at)
    )[0] ?? null;
  const topHypothesis = latestReport?.hypotheses[0] ?? null;
  const unresolvedCount = detail.alerts.filter(
    (a) => a.link_status === 'UNRESOLVED'
  ).length;
  const primaryAssetRef = detail.root_asset_ref ?? detail.asset_refs[0] ?? null;
  const resolvedAsset = resolveAssetDisplayName(primaryAssetRef, assetNameMap);
  const effectiveRackId = detail.rack_id ?? resolvedAsset.rackId;
  const unlinkedHost = !primaryAssetRef
    ? extractUnlinkedHostFromTitle(detail.title)
    : null;
  const extraAssetCount = Math.max(
    0,
    detail.asset_refs.length - (primaryAssetRef ? 1 : 0)
  );

  return (
    <>
      <DetailSection
        title="Scope & Blast Radius"
        icon={<Layers className="size-3.5 text-primary" />}
        count={detail.blast_radius_asset_refs.length}
      >
        <dl className="grid grid-cols-2 gap-3 p-3.5 text-xs">
          <div>
            <dt className="text-muted-foreground">Root Asset</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-1.5">
              <IncidentAssetPill
                assetRef={primaryAssetRef}
                assetNameMap={assetNameMap}
                fallbackHost={unlinkedHost}
                extraCount={extraAssetCount}
              />
              <IncidentRackPill rackId={effectiveRackId} />
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Site / Room</dt>
            <dd className="mt-0.5 font-mono text-foreground">
              {[detail.site_id, detail.room_id].filter(Boolean).join(' / ') ||
                '—'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Opened At</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-foreground">
              {formatUtcTimestamp(detail.opened_at)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Linked Ticket</dt>
            <dd className="mt-0.5 font-mono text-foreground">
              {detail.ticket_id ? `#${detail.ticket_id}` : 'None yet'}
            </dd>
          </div>
        </dl>
      </DetailSection>

      <DetailSection
        title="Latest Read-Only AI SRE Summary"
        icon={<Cpu className="size-3.5 text-primary" />}
        count={detail.investigations.length}
      >
        {!latestReport ? (
          latestRun ? (
            <div className="space-y-2 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <InvestigationRunStatusBadge status={latestRun.status} />
                <span className="font-mono tabular-nums text-muted-foreground">
                  {formatUtcTimestamp(latestRun.requested_at)}
                </span>
              </div>
              {latestRun.failure_code ? (
                <div className="rounded border border-critical/35 bg-critical/10 px-2.5 py-1.5 font-mono text-xs text-critical">
                  failure_code: {latestRun.failure_code}
                </div>
              ) : (
                <p className="text-muted-foreground">
                  No completed report yet. Open War Room to monitor
                  investigation run status over SSE.
                </p>
              )}
            </div>
          ) : (
            <p className="p-3.5 text-xs text-muted-foreground">
              {detail.status === 'OPEN'
                ? 'Incident confirmed (OPEN). Waiting for asynchronous AI SRE dispatch when auto-investigation is enabled.'
                : 'No investigation report recorded yet. Confirm candidate to dispatch read-only AI SRE triage.'}
            </p>
          )
        ) : (
          <div className="space-y-3 p-3.5 text-xs">
            {latestReport.status || latestReport.rag_abstained ? (
              <div className="flex flex-wrap items-center gap-2">
                {latestReport.status ? (
                  <InvestigationReportStatusBadge
                    status={latestReport.status}
                  />
                ) : null}
                {latestReport.rag_abstained ? (
                  <span className="rounded border border-critical/40 bg-critical/10 px-2 py-0.5 font-mono text-xs text-critical">
                    RAG Abstained
                  </span>
                ) : null}
              </div>
            ) : null}

            {latestReport.summary ? (
              <p className="line-clamp-3 leading-relaxed text-foreground">
                {latestReport.summary}
              </p>
            ) : null}

            {latestReport.missing_data.length > 0 ? (
              <div className="flex items-start gap-2 rounded border border-amber/40 bg-amber/10 p-2.5 text-amber">
                <AlertTriangle
                  className="mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-mono tabular-nums">
                    {latestReport.missing_data.length}
                  </strong>{' '}
                  telemetry signal(s) marked stale or missing_data (&gt;90s).
                  Inspect full coverage inside War Room.
                </span>
              </div>
            ) : null}

            {topHypothesis ? (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <IncidentAssetPill
                    assetRef={topHypothesis.root_asset_ref}
                    assetNameMap={assetNameMap}
                  />
                  <span className="font-mono tabular-nums text-primary">
                    {formatConfidencePercent(topHypothesis.confidence)}{' '}
                    confidence
                  </span>
                </div>
                <p className="leading-relaxed text-muted-foreground">
                  {topHypothesis.summary}
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground">
                Report generated without ranked root-cause hypotheses.
              </p>
            )}
          </div>
        )}
      </DetailSection>

      <DetailSection
        title="Contributing Alerts"
        icon={<Bell className="size-3.5 text-primary" />}
        count={detail.alerts.length}
        rightSlot={
          unresolvedCount > 0 ? (
            <span className="font-mono text-xs text-amber">
              {unresolvedCount} unresolved
            </span>
          ) : null
        }
      >
        {detail.alerts.length === 0 ? (
          <p className="p-3.5 text-xs text-muted-foreground">
            No alerts linked to this incident yet.
          </p>
        ) : (
          <ul className="divide-y divide-border text-xs">
            {detail.alerts.slice(0, 6).map((alert) => (
              <li
                key={alert.alert_id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="truncate font-mono text-foreground">
                    {alert.rule_uid}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-muted-foreground">
                    {alert.asset_ref ? (
                      <IncidentAssetPill
                        assetRef={alert.asset_ref}
                        assetNameMap={assetNameMap}
                      />
                    ) : (
                      <span>Unresolved asset</span>
                    )}
                    <span>· ×{alert.occurrence_count}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <LinkStatusBadge linkStatus={alert.link_status} />
                  <AlertStatusBadge status={alert.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </DetailSection>
    </>
  );
}
