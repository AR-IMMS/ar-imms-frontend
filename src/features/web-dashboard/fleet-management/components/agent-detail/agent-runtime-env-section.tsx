'use client';

import { KeyRound } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import type { FleetAssetAssociation } from '@/types/fleet-inventory';
import {
  FLEET_ASSOCIATION_STATUS_STYLES,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';

interface AgentRuntimeEnvSectionProps {
  configuredEnvKeys: readonly string[];
  runtimeLoading: boolean;
  associations: readonly FleetAssetAssociation[];
  associationsLoading: boolean;
}

export function AgentRuntimeEnvSection({
  configuredEnvKeys,
  runtimeLoading,
  associations,
  associationsLoading,
}: AgentRuntimeEnvSectionProps) {
  return (
    <>
      <DetailSection
        title="Configured Collector Env Keys"
        count={configuredEnvKeys.length}
        icon={<KeyRound className="size-3.5 text-amber" strokeWidth={1.8} />}
      >
        {runtimeLoading ? (
          <p className="px-3.5 py-3 text-xs text-muted-foreground">
            Loading configured environment keys…
          </p>
        ) : configuredEnvKeys.length === 0 ? (
          <p className="px-3.5 py-3 text-xs text-muted-foreground">
            No environment keys reported by the collector host.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5 p-3.5">
            {configuredEnvKeys.map((key) => (
              <code
                key={key}
                className="rounded border border-neon-green/35 bg-neon-green/10 px-2 py-0.5 font-mono text-xs font-medium text-neon-green"
              >
                {key}
              </code>
            ))}
          </div>
        )}
      </DetailSection>

      <DetailSection
        title="Asset Association History"
        count={associations.length}
      >
        {associationsLoading ? (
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
    </>
  );
}
