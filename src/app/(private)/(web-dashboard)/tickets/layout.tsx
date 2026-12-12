import type { ReactNode } from 'react';

export default function TicketLayout({ children }: { children: ReactNode }) {
  return (
    <div data-ticket-workspace className="flex min-h-0 flex-1 flex-col">
      {children}
    </div>
  );
}
