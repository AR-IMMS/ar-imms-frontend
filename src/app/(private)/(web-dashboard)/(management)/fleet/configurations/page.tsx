'use client';

import { FileCode2 } from 'lucide-react';
import { FleetComingSoonShell } from '@/features/web-dashboard/fleet-management/components/shared/fleet-coming-soon-shell';

export default function FleetConfigurationsPage() {
  return (
    <FleetComingSoonShell
      title="Configuration Library"
      description="Revision library, Raw YAML editor, Starter Templates, and the Dual-Mode Visual Composer are scheduled for Phase 3."
      icon={FileCode2}
    />
  );
}
