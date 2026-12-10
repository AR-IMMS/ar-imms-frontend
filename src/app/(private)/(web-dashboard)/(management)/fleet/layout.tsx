'use client';

import { useEffect, type ReactNode } from 'react';
import { useFleetStore } from '@/features/web-dashboard/fleet-management/hooks/useFleetStore';

export default function FleetManagementLayout({
  children,
}: {
  children: ReactNode;
}) {
  useEffect(() => {
    return () => {
      useFleetStore.getState().resetTransientState();
    };
  }, []);

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      {children}
    </div>
  );
}
