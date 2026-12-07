'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  LifeBuoy,
  Server,
  Settings,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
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

type NavItem = {
  icon: LucideIcon;
  label: string;
  to: string;
  badge?: string;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

const sections: NavSection[] = [
  {
    title: 'Operations',
    items: [
      // { icon: LayoutGrid, label: "Overview", to: "/overview" },
      // { icon: Gauge, label: "Operations", to: "/operations" },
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
      // { icon: FileText, label: "Audit Logs", to: "/audit" },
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

/* ---------- Helper Components ---------- */
function NavLink({
  icon: Icon,
  label,
  to,
  active,
  badge,
  isCollapsed,
}: NavItem & { active?: boolean; isCollapsed: boolean }) {
  const content = (
    <Link
      href={to}
      aria-current={active ? 'page' : undefined}
      className={`group/link relative flex h-9 items-center rounded-md border text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isCollapsed
          ? 'mx-auto size-9 justify-center px-0'
          : 'w-full gap-2.5 px-3'
      } ${
        active
          ? isCollapsed
            ? 'border-border bg-surface-2 font-semibold text-primary'
            : 'border-border/80 bg-surface-2 font-semibold text-foreground'
          : 'border-transparent text-muted-foreground hover:bg-surface-2/70 hover:text-foreground'
      }`}
    >
      {!isCollapsed && active && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-primary"
        />
      )}
      <Icon
        className={`size-4 shrink-0 transition-colors duration-150 ${
          active ? 'text-primary' : 'group-hover/link:text-foreground'
        }`}
        strokeWidth={1.8}
        aria-hidden="true"
      />
      {!isCollapsed && (
        <span className="flex-1 truncate text-left">{label}</span>
      )}
      {!isCollapsed && badge && (
        <span className="rounded border border-critical/30 bg-critical/10 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-critical">
          {badge}
        </span>
      )}
      {isCollapsed && badge && (
        <span className="absolute right-1 top-1 size-2 rounded-full border border-background bg-critical" />
      )}
    </Link>
  );

  return (
    <Tooltip content={label} enabled={isCollapsed}>
      {content}
    </Tooltip>
  );
}

function SidebarSection({
  title,
  items,
  pathname,
  isCollapsed,
  showDivider,
}: NavSection & {
  pathname: string;
  isCollapsed: boolean;
  showDivider: boolean;
}) {
  return (
    <section className="space-y-1.5">
      {isCollapsed ? (
        showDivider && <div className="mx-2 my-2 border-t border-border" />
      ) : (
        <div className="truncate px-3 font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground/80">
          {title}
        </div>
      )}
      <div className="space-y-1">
        {items.map((item) => (
          <NavLink
            key={item.label}
            {...item}
            active={isActivePath(pathname, item.to)}
            isCollapsed={isCollapsed}
          />
        ))}
      </div>
    </section>
  );
}

/* ---------- Render ---------- */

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
