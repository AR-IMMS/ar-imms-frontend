'use client';

import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Cpu, Radio } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import Stat from '@/components/common/stat';
import type { FleetAgent, FleetAgentRuntime } from '@/types/fleet-inventory';
import {
  FLEET_ASSOCIATION_STATUS_TONE,
  FLEET_CONNECTIVITY_TONE,
  FLEET_OS_LABEL,
  FLEET_TRUST_STATUS_TONE,
} from '../../lib/fleet-constants';
import {
  FLEET_ASSOCIATION_LIST_LIMIT,
  FLEET_ASSOCIATION_STATUS_STYLES,
  FLEET_CAPABILITY_LABELS,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { useFleetAssetAssociationListQuery } from '@/hooks/fleet/use-fleet-inventory-queries';
import type { MappedNodeInfo } from '../inventory/fleet-inventory-table';
import { AgentComponentsSection } from './agent-components-section';

interface AgentOverviewTabProps {
  agent: FleetAgent;
  nodeInfo?: MappedNodeInfo;
  runtime?: FleetAgentRuntime;
  runtimeLoading: boolean;
  runtimeError: boolean;
}

export function AgentOverviewTab({
  agent,
  nodeInfo,
  runtime,
  runtimeLoading,
  runtimeError,
}: AgentOverviewTabProps) {
  const components = runtime?.available_components.items ?? [];
  const componentsHash = runtime?.available_components.hash;
  const capabilities = runtime?.advertised_capabilities ?? [];
  const associationsQuery = useFleetAssetAssociationListQuery({
    agent_id: agent.agent_id,
    limit: FLEET_ASSOCIATION_LIST_LIMIT,
  });
  const associations = associationsQuery.data?.data ?? [];
  const tagEntries = Object.entries(runtime?.host_tags ?? {});
  const nodeId = agent.node?.id;
  const nodeName = agent.node?.name ?? nodeInfo?.name;
  const nodeHref =
    nodeId && nodeInfo?.rackId
      ? `/monitoring/${encodeURIComponent(nodeInfo.rackId)}/${encodeURIComponent(nodeId)}`
      : '/assets';

  const osText = runtime?.os
    ? (FLEET_OS_LABEL[runtime.os as keyof typeof FLEET_OS_LABEL] ?? runtime.os)
    : '—';
  const connectivity = runtime
    ? runtime.live
      ? 'ONLINE'
      : 'OFFLINE'
    : 'UNKNOWN';
  const platformSummary = runtimeLoading
    ? 'Loading…'
    : runtime?.env
      ? `${osText} · ${runtime.env}`
      : osText;
  const collectorSummary = runtimeLoading
    ? 'Loading…'
    : runtime
      ? `${runtime.service_name ?? 'otelcol'}${runtime.service_version ? ` · v${runtime.service_version}` : ''}`
      : '—';

  return (
    <div className="space-y-3.5">
      <DetailSection title="Agent & Host Context">
        <div className="grid grid-cols-3 gap-2 border-b border-border p-3">
          <Stat
            label="Agent Status"
            value={agent.trust_status ?? '–'}
            tone={
              FLEET_TRUST_STATUS_TONE[
                agent.trust_status as keyof typeof FLEET_TRUST_STATUS_TONE
              ]
            }
            mono
            themeConfig="bg-surface-2"
          />
          <Stat
            label="Association Status"
            value={agent.asset_association?.association_status ?? '–'}
            tone={
              FLEET_ASSOCIATION_STATUS_TONE[
                agent.asset_association
                  ?.association_status as keyof typeof FLEET_ASSOCIATION_STATUS_TONE
              ]
            }
            mono
            themeConfig="bg-surface-2"
          />
          <Stat
            label="Connection Status"
            value={connectivity}
            tone={
              FLEET_CONNECTIVITY_TONE[
                connectivity as keyof typeof FLEET_CONNECTIVITY_TONE
              ]
            }
            mono
            themeConfig="bg-surface-2"
          />
        </div>

        <dl className="divide-y divide-border text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
            <dt className="text-muted-foreground">Mapped Asset</dt>
            <dd className="flex flex-wrap items-center gap-2">
              {nodeId ? (
                <>
                  <Link
                    href={nodeHref}
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{nodeName ?? 'View node'}</span>
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Link>
                  <CopyableUserId value={nodeId} />
                </>
              ) : (
                <span className="font-mono text-muted-foreground">Unbound</span>
              )}
            </dd>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
            <dt className="text-muted-foreground">Association ID</dt>
            <dd className="flex flex-wrap items-center gap-2">
              {agent.asset_association ? (
                <CopyableUserId
                  value={agent.asset_association.asset_association_id}
                />
              ) : (
                <span className="font-mono text-muted-foreground">—</span>
              )}
            </dd>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
            <dt className="text-muted-foreground">Platform</dt>
            <dd className="font-mono tabular-nums text-foreground">
              {platformSummary.toUpperCase()}
            </dd>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
            <dt className="text-muted-foreground">Collector & Version</dt>
            <dd className="font-mono tabular-nums text-foreground">
              {collectorSummary}
            </dd>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
            <dt className="text-muted-foreground">Components Synced</dt>
            <dd className="font-mono tabular-nums text-foreground">
              {formatFleetTimestamp(runtime?.available_components.reported_at)}
            </dd>
          </div>

          {tagEntries.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
              <dt className="text-muted-foreground">Host Tags</dt>
              <dd className="flex flex-wrap justify-end gap-1.5">
                {tagEntries.map(([key, val]) => (
                  <span
                    key={key}
                    className="rounded border border-border bg-background px-2 py-0.5 font-mono text-foreground"
                  >
                    {key}={val}
                  </span>
                ))}
              </dd>
            </div>
          ) : null}
        </dl>
      </DetailSection>

      {runtimeError ? (
        <DetailSection
          title="Live Runtime Unavailable"
          icon={<Radio className="size-3.5 text-amber" strokeWidth={1.8} />}
        >
          <p className="px-3.5 py-3 text-xs text-muted-foreground">
            Live OpAMP runtime snapshot is currently unavailable for this agent.
          </p>
        </DetailSection>
      ) : (
        <>
          <DetailSection
            title="OpAMP Capabilities"
            count={capabilities.length}
            icon={
              <Cpu className="size-3.5 text-entity-node" strokeWidth={1.8} />
            }
          >
            {capabilities.length === 0 ? (
              <p className="px-3.5 py-3 text-xs text-muted-foreground">
                No capabilities advertised yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 p-3.5 sm:grid-cols-3">
                {capabilities.map((cap) => (
                  <div
                    key={cap}
                    title={cap}
                    className="flex items-center gap-2 text-xs text-foreground"
                  >
                    <CheckCircle2
                      className="size-3.5 shrink-0 text-neon-green"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {FLEET_CAPABILITY_LABELS[cap] ?? cap}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </DetailSection>

          <AgentComponentsSection
            items={components}
            hash={componentsHash}
            complete={runtime?.available_components.complete ?? false}
          />
        </>
      )}

      <DetailSection
        title="Asset Association History"
        count={associations.length}
      >
        {associationsQuery.isLoading ? (
          <p className="px-3.5 py-3 text-xs text-muted-foreground">
            Loading association history…
          </p>
        ) : associations.length === 0 ? (
          <p className="px-3.5 py-3 text-xs text-muted-foreground">
            No asset association records found for this agent.
          </p>
        ) : (
          <div className="divide-y divide-border text-xs">
            {associations.map((assoc) => (
              <div
                key={assoc.asset_association_id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-xs font-medium ${FLEET_ASSOCIATION_STATUS_STYLES[assoc.association_status]}`}
                    >
                      {assoc.association_status}
                    </span>
                    <CopyableUserId
                      value={assoc.asset_association_id}
                      size="xs"
                    />
                  </div>
                  <div className="font-mono text-xs text-muted-foreground">
                    Node: {assoc.node_id}
                  </div>
                </div>
                <div className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                  <div>Created {formatFleetTimestamp(assoc.created_at)}</div>
                  {assoc.revoked_at ? (
                    <div className="text-critical">
                      Revoked {formatFleetTimestamp(assoc.revoked_at)}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </DetailSection>
    </div>
  );
}
