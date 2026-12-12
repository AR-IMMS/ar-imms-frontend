import type { ReactNode } from 'react';
import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import '../../ticket-blueprint.css';
import TopBar from '@/components/layout/web-dashboard/topbar';
import Sidebar from '@/components/layout/web-dashboard/sidebar';

const ibmPlexSans = IBM_Plex_Sans({
  variable: '--font-ibm-plex-sans',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  preload: false,
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: '--font-ibm-plex-mono',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  preload: false,
});

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-ticket-dashboard
      className={`${ibmPlexSans.variable} ${ibmPlexMono.variable} flex flex-col h-screen w-screen overflow-hidden text-foreground bg-background`}
    >
      <TopBar />
      <div
        data-ticket-shell
        className="flex flex-1 min-h-0 w-full overflow-hidden"
      >
        <Sidebar />
        <main className="flex-1 min-w-0 overflow-hidden flex flex-col">
          {children}
        </main>
      </div>
    </div>
  );
}
