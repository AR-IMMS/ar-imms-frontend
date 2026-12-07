'use client';

import { CpuIcon, Monitor } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import Stat from '@/components/common/stat';
import { UNAVAILABLE_FIELD_TEXT } from '../../lib/constant';
import { DetailSection } from './detail-section';

interface NodeHardwareSectionProps {
  modelId: string | null;
  manufacturerSerialNumber: string | null;
}

export function NodeHardwareSection({
  modelId,
  manufacturerSerialNumber,
}: NodeHardwareSectionProps) {
  return (
    <DetailSection
      title="Hardware specifications"
      // icon={<Monitor className="size-3.5 text-entity-node" />}
    >
      <dl className="divide-y divide-border border-b border-border">
        <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs">
          <dt className="text-muted-foreground">Serial number</dt>
          <dd>
            {manufacturerSerialNumber ? (
              <CopyableUserId value={manufacturerSerialNumber} />
            ) : (
              <span className="font-mono text-muted-foreground">
                {UNAVAILABLE_FIELD_TEXT}
              </span>
            )}
          </dd>
        </div>

        <SpecRow label="Model" value={modelId || UNAVAILABLE_FIELD_TEXT} />
        <SpecRow label="Primary IP" value={UNAVAILABLE_FIELD_TEXT} />
        <SpecRow label="MAC address" value={UNAVAILABLE_FIELD_TEXT} />
        <SpecRow label="Platform OS" value={UNAVAILABLE_FIELD_TEXT} />
        <SpecRow label="Vendor" value={UNAVAILABLE_FIELD_TEXT} />
      </dl>

      <div className="grid grid-cols-2 gap-2 p-3.5">
        <Stat
          icon={<CpuIcon className="size-3.5 text-entity-node" />}
          label="CPU architecture"
          value={UNAVAILABLE_FIELD_TEXT}
          mono
          themeConfig="bg-surface-2/60"
        />
        <Stat
          icon={<CpuIcon className="size-3.5 text-entity-node" />}
          label="CPU logical cores"
          value={UNAVAILABLE_FIELD_TEXT}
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
