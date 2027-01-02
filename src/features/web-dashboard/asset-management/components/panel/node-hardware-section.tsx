'use client';

import { Cpu, Network } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { SpecRow } from '@/components/common/spec-row';
import Stat from '@/components/common/stat';
import type { AssetApiHardware } from '@/types/assets';
import { UNAVAILABLE_FIELD_TEXT } from '../../lib/constant';
import { DetailSection } from './detail-section';

interface NodeHardwareSectionProps {
  modelId: string | null;
  manufacturerSerialNumber: string | null;
  hardware?: AssetApiHardware | null;
  hasAgent?: boolean;
}

function formatObservedAt(value?: string | null): string {
  if (!value) return UNAVAILABLE_FIELD_TEXT;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return `${parsed.toISOString().replace('T', ' ').slice(0, 19)} UTC`;
}

export function NodeHardwareSection({
  modelId,
  manufacturerSerialNumber,
  hardware,
  hasAgent = false,
}: NodeHardwareSectionProps) {
  const effectiveSerial =
    hardware?.serial_number || manufacturerSerialNumber || null;
  const ipAddresses = hardware?.ip_addresses ?? [];

  return (
    <DetailSection title="Hardware specifications">
      {!hardware && !hasAgent && (
        <div className="border-b border-border bg-surface-2/40 px-3.5 py-2.5 text-xs text-muted-foreground">
          Logical node — hardware specifications will populate automatically
          after an Agent connects.
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 border-b border-border p-3.5">
        <Stat
          icon={<Cpu className="size-3.5 text-entity-node" />}
          label="CPU architecture"
          value={hardware?.cpu_arch || UNAVAILABLE_FIELD_TEXT}
          mono
          themeConfig="bg-surface-2/60"
        />
        <Stat
          icon={<Network className="size-3.5 text-entity-node" />}
          label="IP addresses"
          value={
            ipAddresses.length > 0
              ? String(ipAddresses.length)
              : UNAVAILABLE_FIELD_TEXT
          }
          mono
          themeConfig="bg-surface-2/60"
        />
      </div>

      <dl className="divide-y divide-border">
        <SpecRow
          label="Hostname"
          value={hardware?.hostname}
          copyable
          fallback={UNAVAILABLE_FIELD_TEXT}
        />
        <SpecRow
          label="Serial number"
          value={effectiveSerial}
          copyable
          fallback={UNAVAILABLE_FIELD_TEXT}
        />
        <SpecRow
          label="Primary IP"
          value={hardware?.primary_ip}
          copyable
          fallback={UNAVAILABLE_FIELD_TEXT}
        />
        <SpecRow
          label="OS version"
          value={hardware?.os_version || hardware?.os}
          wrap
          fallback={UNAVAILABLE_FIELD_TEXT}
        />
        <SpecRow
          label="Vendor"
          value={hardware?.vendor}
          wrap
          fallback={UNAVAILABLE_FIELD_TEXT}
        />
        <SpecRow
          label="Observed at"
          value={
            hardware?.observed_at
              ? formatObservedAt(hardware.observed_at)
              : null
          }
          mono
          fallback={UNAVAILABLE_FIELD_TEXT}
        />
        {modelId ? <SpecRow label="Model" value={modelId} wrap /> : null}
      </dl>

      {ipAddresses.length > 0 ? (
        <div className="space-y-2 border-t border-border">
          <span className="block px-3.5 pt-3 font-mono text-xs font-medium uppercase text-muted-foreground">
            Network interfaces ({ipAddresses.length})
          </span>

          <ul className="custom-scrollbar max-h-40 space-y-1.5 pl-3.5 pr-1 pb-3 overflow-y-auto">
            {ipAddresses.map((ip) => {
              const isPrimary = Boolean(
                hardware?.primary_ip && ip === hardware.primary_ip
              );
              return (
                <li
                  key={ip}
                  className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-border bg-surface-2/60 px-2.5 py-1.5"
                >
                  {isPrimary ? (
                    <span className="shrink-0 rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 font-mono text-xs font-semibold text-primary">
                      PRIMARY
                    </span>
                  ) : null}
                  <CopyableUserId
                    value={ip}
                    size="xs"
                    className={
                      isPrimary ? 'min-w-0' : 'min-w-0 flex-1 justify-between'
                    }
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </DetailSection>
  );
}
