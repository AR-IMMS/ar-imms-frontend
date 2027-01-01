'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import isActivePath from '@/lib/utils/isActivePath';
import { Tooltip } from '@/components/common/tooltip';

export type NavSubItem = {
  icon: LucideIcon;
  label: string;
  to: string;
  exact?: boolean;
};

export type NavItem = {
  icon: LucideIcon;
  label: string;
  to: string;
  activePrefix?: string;
  badge?: string;
  children?: NavSubItem[];
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export function isItemActive(
  pathname: string,
  to: string,
  exact?: boolean
): boolean {
  return exact ? pathname === to : isActivePath(pathname, to);
}

export function NavLink({
  icon: Icon,
  label,
  to,
  active,
  badge,
  isCollapsed,
  compact = false,
}: NavItem & {
  active?: boolean;
  isCollapsed: boolean;
  compact?: boolean;
}) {
  const heightClass = compact ? 'h-8' : 'h-9';
  const content = (
    <Link
      href={to}
      aria-current={active ? 'page' : undefined}
      className={`group/link relative flex ${heightClass} items-center rounded-md border text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isCollapsed
          ? 'mx-auto size-9 justify-center px-0'
          : 'w-full gap-2.5 px-3'
      } ${
        active
          ? isCollapsed
            ? 'border-primary/35 bg-primary/10 font-semibold text-primary'
            : 'border-primary/35 bg-primary/10 font-semibold text-foreground'
          : 'border-transparent text-muted-foreground hover:bg-surface-2/70 hover:text-foreground'
      }`}
    >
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

export function ExpandableNavGroup({
  item,
  pathname,
  isCollapsed,
}: {
  item: NavItem;
  pathname: string;
  isCollapsed: boolean;
}) {
  const isGroupActive = isItemActive(pathname, item.to, false);
  const [userOverride, setUserOverride] = useState<boolean | null>(null);
  const isOpen = userOverride ?? isGroupActive;
  const Icon = item.icon;
  const children = item.children ?? [];

  if (isCollapsed) {
    return (
      <NavLink {...item} active={isGroupActive} isCollapsed={isCollapsed} />
    );
  }

  return (
    <div className="space-y-1">
      <div
        className={`group/link flex h-9 items-center rounded-md border text-[13px] transition-colors duration-150 ${
          isGroupActive
            ? 'border-primary/35 bg-primary/10 font-semibold text-foreground'
            : 'border-transparent text-muted-foreground hover:bg-surface-2/70 hover:text-foreground'
        }`}
      >
        <Link
          href={item.to}
          onClick={() => setUserOverride(true)}
          aria-current={pathname === item.to ? 'page' : undefined}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-l-md py-1.5 pl-3 pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon
            className={`size-4 shrink-0 transition-colors duration-150 ${
              isGroupActive
                ? 'text-primary'
                : 'group-hover/link:text-foreground'
            }`}
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span className="flex-1 truncate text-left">{item.label}</span>
        </Link>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={
            isOpen ? `Collapse ${item.label} menu` : `Expand ${item.label} menu`
          }
          onClick={() => setUserOverride(!isOpen)}
          className="mr-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronDown
            className={`size-3.5 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </button>
      </div>

      {isOpen && (
        <div className="ml-4 space-y-1 border-l border-border pl-2.5">
          {children.map((child) => (
            <NavLink
              key={child.to}
              icon={child.icon}
              label={child.label}
              to={child.to}
              active={isItemActive(pathname, child.to, child.exact)}
              isCollapsed={false}
              compact
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function SidebarSection({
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
        {items.map((item) =>
          item.children?.length ? (
            <ExpandableNavGroup
              key={item.label}
              item={item}
              pathname={pathname}
              isCollapsed={isCollapsed}
            />
          ) : (
            <NavLink
              key={item.label}
              {...item}
              active={isActivePath(pathname, item.activePrefix ?? item.to)}
              isCollapsed={isCollapsed}
            />
          )
        )}
      </div>
    </section>
  );
}
