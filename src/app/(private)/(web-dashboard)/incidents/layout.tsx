'use client';

import { useEffect, type ReactNode } from 'react';
import { useIncidentStore } from '@/features/web-dashboard/incidents/hooks/useIncidentStore';

export default function IncidentsLayout({
  children,
}: {
  children: ReactNode;
}) {
  useEffect(() => {
    return () => {
      useIncidentStore.getState().resetTransientState();
    };
  }, []);

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      {children}
    </div>
  );
}
