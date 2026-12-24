'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ConfigBuilderView } from '@/features/web-dashboard/fleet-management/components/builder/config-builder-view';
import type { ConfigBuilderMode } from '@/features/web-dashboard/fleet-management/lib/fleet-config-builder-utils';
import { FleetTableSkeleton } from '@/features/web-dashboard/fleet-management/components/shared/fleet-state-views';

function parseBuilderMode(raw: string | null): ConfigBuilderMode | undefined {
  if (raw === 'templates' || raw === 'visual' || raw === 'yaml') {
    return raw;
  }
  return undefined;
}

function NewConfigurationPageContent() {
  const searchParams = useSearchParams();
  const initialMode = parseBuilderMode(searchParams.get('mode'));
  const cloneFrom = searchParams.get('cloneFrom') ?? undefined;

  return (
    <ConfigBuilderView
      lifecycle="create"
      initialMode={initialMode}
      cloneFromConfigId={cloneFrom}
    />
  );
}

export default function FleetConfigurationNewPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <FleetTableSkeleton rows={8} />
        </div>
      }
    >
      <NewConfigurationPageContent />
    </Suspense>
  );
}
