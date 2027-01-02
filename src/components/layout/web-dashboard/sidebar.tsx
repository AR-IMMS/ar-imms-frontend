'use client';

import { usePathname } from 'next/navigation';
import {
  Activity,
  BellRing,
  ChevronLeft,
  Cpu,
  FileCode2,
  LifeBuoy,
  Network,
  Radio,
  Rocket,
  ScrollText,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Users,
  Wrench,
} from 'lucide-react';
import isActivePath from '@/lib/utils/isActivePath';
import { useSidebar } from '@/hooks/common/use-ui-config';
import { Tooltip } from '@/components/common/tooltip';
import { useAuth } from '@/hooks/auth/use-auth';
import { canAccessRoutePath } from '@/lib/auth/auth-permissions';
import { ticketHome } from '@/lib/auth/ticket-access';
import type { IamCurrentPrincipal } from '@/types/iam';
import {
  NavLink,
  SidebarSection,
  type NavItem,
  type NavSection,
} from './sidebar-nav-items';

const sections: NavSection[] = [
  {
    title: 'Operations',
    items: [
      {
        icon: Activity,
        label: 'Monitoring',
        to: '/monitoring',
      },
      {
        icon: ShieldAlert,
        label: 'Incidents',
        to: '/incidents',
        children: [
          {
            icon: ShieldAlert,
            label: 'Queue',
            to: '/incidents',
            exact: true,
          },
          {
            icon: BellRing,
            label: 'Live Alerts',
            to: '/incidents/alerts',
          },
          {
            icon: Network,
            label: 'Asset Graph',
            to: '/incidents/graph',
          },
        ],
      },
      {
        icon: Wrench,
        label: 'Maintenance',
        to: '/maintenance',
      },
      {
        icon: Ticket,
        label: 'Tickets',
        to: '/tickets',
      },
    ],
  },
  {
    title: 'Management',
    items: [
      {
        icon: Users,
        label: 'Users',
        to: '/users',
      },
      {
        icon: Server,
        label: 'Assets',
        to: '/assets',
      },
      {
        icon: Cpu,
        label: 'Fleet',
        to: '/fleet',
        children: [
          {
            icon: Radio,
            label: 'Inventory',
            to: '/fleet',
            exact: true,
          },
          {
            icon: FileCode2,
            label: 'Configurations',
            to: '/fleet/configurations',
          },
          {
            icon: Rocket,
            label: 'Deployments',
            to: '/fleet/deployments',
          },
          {
            icon: ShieldCheck,
            label: 'Policies',
            to: '/fleet/policies',
          },
          {
            icon: ScrollText,
            label: 'Audit Log',
            to: '/fleet/audit',
          },
        ],
      },
    ],
  },
];

const footerItems: NavItem[] = [
  { icon: Settings, label: 'Settings', to: '/settings' },
  { icon: LifeBuoy, label: 'Support', to: '/support' },
];

function buildSections(user: IamCurrentPrincipal | null): NavSection[] {
  const ticketTarget = ticketHome(user);

  return sections
    .map((section) => ({
      ...section,
      items: section.items.flatMap((item) => {
        if (item.children?.length) {
          const children = item.children.filter((child) =>
            canAccessRoutePath(user, child.to)
          );
          if (!children.length) return [];
          const parentTarget = canAccessRoutePath(user, item.to)
            ? item.to
            : children[0].to;
          return [{ ...item, to: parentTarget, children }];
        }
        if (!canAccessRoutePath(user, item.to)) return [];
        if (item.to === '/tickets') {
          return ticketTarget
            ? [{ ...item, to: ticketTarget, activePrefix: '/tickets' }]
            : [];
        }
        return [item];
      }),
    }))
    .filter((section) => section.items.length > 0);
}

export default function Sidebar() {
  const pathname = usePathname();
  const { isCollapsed, toggleSidebar } = useSidebar();
  const { user } = useAuth();
  const visibleSections = buildSections(user);

  return (
    <aside
      aria-label="Primary sidebar"
      className={`z-20 hidden h-[calc(100vh-56px)] shrink-0 flex-col gap-5 border-r border-sidebar-border bg-sidebar py-4 transition-[width] duration-200 ease-out lg:sticky lg:top-14 lg:flex ${
        isCollapsed ? 'w-14 px-2' : 'w-56 px-3'
      }`}
    >
      <nav aria-label="Main navigation" className="space-y-5">
        {visibleSections.map((section, idx) => (
          <SidebarSection
            key={section.title}
            {...section}
            pathname={pathname}
            isCollapsed={isCollapsed}
            showDivider={idx > 0}
          />
        ))}
      </nav>

      <div className="mt-auto space-y-3">
        <section className="space-y-1.5">
          {isCollapsed ? (
            <div className="mx-2 my-2 border-t border-border" />
          ) : (
            <div className="truncate px-3 font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground/80">
              Utilities
            </div>
          )}
          <div className="space-y-1">
            {footerItems.map((item) => (
              <NavLink
                key={item.label}
                {...item}
                active={isActivePath(pathname, item.to)}
                isCollapsed={isCollapsed}
              />
            ))}
          </div>
        </section>

        <div className="border-t border-border pt-3">
          <Tooltip content="Expand sidebar" enabled={isCollapsed}>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`group/toggle relative flex h-9 cursor-pointer items-center rounded-md border border-transparent text-[13px] text-muted-foreground transition-colors duration-150 hover:bg-surface-2/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isCollapsed
                  ? 'mx-auto size-9 justify-center px-0'
                  : 'w-full gap-2.5 px-3'
              }`}
            >
              <ChevronLeft
                className={`size-4 shrink-0 transition-transform duration-200 ${
                  isCollapsed ? 'rotate-180' : ''
                }`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
              {!isCollapsed && (
                <span className="flex-1 truncate text-left">Collapse</span>
              )}
            </button>
          </Tooltip>
        </div>
      </div>
    </aside>
  );
}
