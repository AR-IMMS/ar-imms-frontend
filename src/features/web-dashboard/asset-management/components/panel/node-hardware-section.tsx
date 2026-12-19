'use client';

import { CpuIcon } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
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

export function NodeHardwareSection({
  modelId,
  manufacturerSerialNumber,
  hardware,
  hasAgent = false,
}: NodeHardwareSectionProps) {
  const effectiveSerial =
    manufacturerSerialNumber || hardware?.serial_number || null;
  const platformOs =
    hardware?.os_version || hardware?.os || UNAVAILABLE_FIELD_TEXT;

  return (
    <DetailSection title="Hardware specifications">
      {!hardware && !hasAgent && (
        <div className="border-b border-border bg-surface-2/40 px-3.5 py-2 text-[11px] text-muted-foreground">
          Logical node — hardware specifications will populate automatically
          after an Agent connects.
        </div>
      )}
      <dl className="divide-y divide-border border-b border-border">
        <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs">
          <dt className="text-muted-foreground">Serial number</dt>
          <dd>
            {effectiveSerial ? (
              <CopyableUserId value={effectiveSerial} />
            ) : (
              <span className="font-mono text-muted-foreground">
                {UNAVAILABLE_FIELD_TEXT}
              </span>
            )}
          </dd>
        </div>

        <SpecRow label="Model" value={modelId || UNAVAILABLE_FIELD_TEXT} />
        <SpecRow
          label="Primary IP"
          value={hardware?.primary_ip || UNAVAILABLE_FIELD_TEXT}
        />
        <SpecRow label="Platform OS" value={platformOs} />
        <SpecRow
          label="Vendor"
          value={hardware?.vendor || UNAVAILABLE_FIELD_TEXT}
        />
      </dl>

      <div className="grid grid-cols-2 gap-2 p-3.5">
        <Stat
          icon={<CpuIcon className="size-3.5 text-entity-node" />}
          label="CPU architecture"
          value={hardware?.cpu_arch || UNAVAILABLE_FIELD_TEXT}
          mono
          themeConfig="bg-surface-2/60"
        />
        <Stat
          icon={<CpuIcon className="size-3.5 text-entity-node" />}
          label="Host IPs"
          value={
            hardware?.ip_addresses?.length
              ? `${hardware.ip_addresses.length}`
              : UNAVAILABLE_FIELD_TEXT
          }
          mono
          themeConfig="bg-surface-2/60"
        />
      </div>
    </DetailSection>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate text-right font-mono font-medium text-foreground">
        {value}
      </dd>
    </div>
  );
}
