'use client';

import { useMemo } from 'react';
import { Activity, Cpu, Layers, Server } from 'lucide-react';
import Stat from '@/components/common/stat';
import type { FleetAgent } from '@/types/fleet-inventory';

export function FleetInventoryKpis({ agents }: { agents: FleetAgent[] }) {
  const kpis = useMemo(() => {
    let active = 0;
    let online = 0;
    let linux = 0;
    let windows = 0;
    const envs = new Set<string>();

    for (const agent of agents) {
      if (agent.trust_status === 'ACTIVE') active += 1;
      if (agent.connectivity === 'ONLINE') online += 1;
      if (agent.os === 'linux') linux += 1;
      if (agent.os === 'windows') windows += 1;
      if (agent.env) envs.add(agent.env);
    }

    const envList = [...envs];
    const envSummary =
      envList.length > 0
        ? `${envList.length} (${envList.slice(0, 2).join(', ')})`
        : '0';

    return {
      totalValue: `${agents.length} (${active} active)`,
      connectivityValue: `${online} / ${agents.length} online`,
      osValue: `${linux} Linux · ${windows} Win`,
      envSummary,
    };
  }, [agents]);

  return (
    <section
      aria-label="Current page summary"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      <Stat
        label="Loaded Agents (Page)"
        value={kpis.totalValue}
        mono
        icon={<Server className="size-4 text-primary" strokeWidth={1.8} />}
      />
      <Stat
        label="Session Connectivity (Page)"
        value={kpis.connectivityValue}
        mono
        tone="text-neon-green"
        icon={<Activity className="size-4 text-neon-green" strokeWidth={1.8} />}
      />
      <Stat
        label="OS Distribution (Page)"
        value={kpis.osValue}
        mono
        icon={<Cpu className="size-4 text-entity-node" strokeWidth={1.8} />}
      />
      <Stat
        label="Environments (Page)"
        value={kpis.envSummary}
        mono
        icon={
          <Layers className="size-4 text-muted-foreground" strokeWidth={1.8} />
        }
      />
    </section>
  );
}
