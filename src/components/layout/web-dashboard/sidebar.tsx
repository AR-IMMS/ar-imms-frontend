'use client';

import { usePathname } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  Cpu,
  FileCode2,
  LifeBuoy,
  Radio,
  Rocket,
  ScrollText,
  Server,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import isActivePath from '@/lib/utils/isActivePath';
import { useSidebar } from '@/hooks/common/use-ui-config';
import { Tooltip } from '@/components/common/tooltip';
import { useAuth } from '@/hooks/auth/use-auth';
import {
  getRequiredRoutePermission,
  hasAnyRole,
  hasPermission,
  hasRole,
} from '@/lib/auth/auth-permissions';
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
        icon: AlertTriangle,
        label: 'Alerts & Tickets',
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

function getTicketNavTarget(user: IamCurrentPrincipal | null) {
  if (
    hasRole(user, 'TECHNICIAN') &&
    !hasAnyRole(user, ['IT_ADMIN', 'OPERATOR'])
  ) {
    return '/tickets/me';
  }

  return '/tickets';
}

function buildSections(user: IamCurrentPrincipal | null): NavSection[] {
  const ticketTarget = getTicketNavTarget(user);

  return sections
    .map((section) => ({
      ...section,
      items: section.items
        .filter((item) => {
          const permission = getRequiredRoutePermission(item.to);
          return !permission || hasPermission(user, permission);
        })
        .map((item) =>
          item.to === '/tickets' ? { ...item, to: ticketTarget } : item
        ),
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
      <nav aria-label="Main navigation" className="space-y-5 overflow-y-auto">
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
