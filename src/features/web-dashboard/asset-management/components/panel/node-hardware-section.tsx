'use client';

import { CpuIcon, Monitor } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import Stat from '@/components/common/stat';
import { UNAVAILABLE_FIELD_TEXT } from '../../lib/constant';

interface NodeHardwareSectionProps {
  modelId: string | null;
  manufacturerSerialNumber: string | null;
}

export function NodeHardwareSection({
  modelId,
  manufacturerSerialNumber,
}: NodeHardwareSectionProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 label-mono text-[11px] text-muted-foreground light:font-bold border-b border-[#25304A]/60 pb-1">
        <Monitor className="size-3 text-cyan-ice" /> HARDWARE SPECIFICATIONS
      </div>

      <div className="panel light:bg-secondary p-3 space-y-2.5 flex flex-col">
        <div className="flex items-center justify-between gap-4">
          <div className="label-mono uppercase text-[11px] text-muted-foreground">
            Serial Number
          </div>
          {manufacturerSerialNumber ? (
            <CopyableUserId value={manufacturerSerialNumber} />
          ) : (
            <span className="text-xs font-mono text-muted-foreground">
              {UNAVAILABLE_FIELD_TEXT}
            </span>
          )}
        </div>

        <SpecRow label="Model" value={modelId || UNAVAILABLE_FIELD_TEXT} />
        <SpecRow label="Primary IP" value={UNAVAILABLE_FIELD_TEXT} />
        <SpecRow label="MAC Address" value={UNAVAILABLE_FIELD_TEXT} />
        <SpecRow label="Platform OS" value={UNAVAILABLE_FIELD_TEXT} />
        <SpecRow label="Vendor" value={UNAVAILABLE_FIELD_TEXT} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stat
          icon={<CpuIcon className="size-3.5 text-purple" />}
          label="CPU ARCHITECTURE"
          value={UNAVAILABLE_FIELD_TEXT}
          mono
          themeConfig="light:bg-background light:border-2 light:border-cyan/45"
        />
        <Stat
          icon={<CpuIcon className="size-3.5 text-purple" />}
          label="CPU LOGICAL CORES"
          value={UNAVAILABLE_FIELD_TEXT}
          mono
          themeConfig="light:bg-background light:border-2 light:border-cyan/45"
        />
      </div>
    </div>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="label-mono uppercase text-[11px] text-muted-foreground">
        {label}
      </div>
      <div className="text-xs font-mono font-semibold text-foreground/80 truncate text-right">
        {value}
      </div>
    </div>
  );
}
