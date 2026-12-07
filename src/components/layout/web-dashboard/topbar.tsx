'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Hexagon } from 'lucide-react';
import { UserDropdown } from './user-dropdown';
import { TicketNotificationCenter } from './ticket-notification-center';

function useCurrentTime() {
  const [t, setT] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setT(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const pad = (n: number) => n.toString().padStart(2, '0');
  const time = `${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}`;
  const date = `${t.getFullYear()}.${pad(t.getMonth() + 1)}.${pad(t.getDate())}`;
  return { time, date };
}

export default function TopBar() {
  const { time, date } = useCurrentTime();

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface-1 px-4 sm:px-6">
      <div className="flex items-center gap-6">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-md transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="grid size-8 place-items-center rounded-md border border-border bg-surface-2">
            <Hexagon className="size-4 text-primary" aria-hidden="true" />
          </div>

          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-foreground">
              AR-IMMS
            </div>
            <div className="text-xs text-muted-foreground">Command Center</div>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden flex-col items-end leading-tight md:flex">
          <div className="font-mono text-xs font-medium tabular-nums text-foreground">
            {time}{' '}
            <span className="ml-1 font-sans text-xs text-muted-foreground">
              Viet Nam
            </span>
          </div>
          <div className="font-mono text-xs tabular-nums text-muted-foreground">
            {date} · Synced
          </div>
        </div>

        <TicketNotificationCenter />
        <UserDropdown />
      </div>
    </header>
  );
}
