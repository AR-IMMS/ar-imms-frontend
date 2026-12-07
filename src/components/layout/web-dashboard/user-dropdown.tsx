'use client';

import { useSyncExternalStore } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { useUiConfigStore } from '@/stores/ui-config-store';
import { useAuth } from '@/hooks/auth/use-auth';
import {
  useLogoutMutation,
  useUpdatePresencePreferenceMutation,
} from '@/hooks/auth/use-auth-mutation';
import { getRoleName } from '@/lib/utils/roleConverter';
import { Avatar } from '@/components/common/avatar';
import { Check, ChevronDown, LogOut, Moon, Sun } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import type { IamPresencePreference, IamPresenceStatus } from '@/types/iam';

const emptySubscribe = () => () => {};
const PRESENCE_PREFERENCE_OPTIONS = [
  { value: 'AUTOMATIC', label: 'Automatic' },
  { value: 'BUSY', label: 'Busy' },
  { value: 'AWAY', label: 'Away' },
] as const satisfies readonly {
  value: IamPresencePreference;
  label: string;
}[];
const PRESENCE_STATUS_STYLES: Record<IamPresenceStatus, string> = {
  ONLINE: 'bg-neon-green',
  BUSY: 'bg-amber',
  AWAY: 'bg-cyan-ice',
  OFFLINE: 'bg-muted-foreground',
};

export function UserDropdown() {
  const { theme, setTheme } = useTheme();
  const uiTheme = useUiConfigStore((state) => state.theme);
  const setUiTheme = useUiConfigStore((state) => state.setTheme);
  const { user } = useAuth();
  const logoutMutation = useLogoutMutation();
  const presencePreferenceMutation = useUpdatePresencePreferenceMutation();

  // Hydration safeguard via useSyncExternalStore to prevent layout shifts and lint errors
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const handleThemeToggle = (checked: boolean) => {
    const nextTheme = checked ? 'dark' : 'light';
    setTheme(nextTheme);
    setUiTheme(nextTheme);
  };

  const handleLogout = (e: Event) => {
    e.preventDefault();
    logoutMutation.mutate();
  };

  const handlePresencePreferenceChange = (value: string) => {
    if (!isPresencePreference(value)) return;

    presencePreferenceMutation.mutate(
      { preference: value },
      {
        onSuccess: () => toast.success('Presence preference updated.'),
        onError: (error: unknown) =>
          toast.error(
            getErrorMessage(error, 'Unable to update your presence preference.')
          ),
      }
    );
  };

  if (!mounted) {
    // Static loading placeholder that perfectly matches the trigger button structure to avoid layout shift
    return (
      <div className="flex items-center gap-2 border-l border-border pl-3 select-none opacity-50">
        <Avatar
          avatarUrl={null}
          fullName={user?.display_name || user?.username || 'N/A'}
          size="sm"
          variant="square"
        />
        <div className="hidden md:block leading-tight text-left">
          <div className="text-xs font-medium text-foreground">
            {user?.username || 'N/A'}
          </div>
          <div className="text-xs text-muted-foreground">
            {getRoleName(user?.role) || 'N/A'}
          </div>
        </div>
        <ChevronDown
          className="size-3.5 text-muted-foreground"
          aria-hidden="true"
        />
      </div>
    );
  }

  const activeTheme = theme || uiTheme;
  const isDark = activeTheme === 'dark' || activeTheme === 'system';

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="group flex cursor-pointer items-center gap-2 rounded-md border-l border-border pl-3 text-left select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar
            avatarUrl={null}
            fullName={user?.display_name || user?.username || 'N/A'}
            size="sm"
            variant="square"
          />
          <div className="hidden md:block leading-tight">
            <div className="text-xs font-medium text-foreground transition-colors group-hover:text-primary">
              {user?.username || 'N/A'}
            </div>
            <div className="text-xs text-muted-foreground">
              {getRoleName(user?.role) || 'N/A'}
            </div>
          </div>
          <ChevronDown
            className="size-3.5 text-muted-foreground transition-colors group-hover:text-primary"
            aria-hidden="true"
          />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-56 overflow-hidden rounded-lg border border-border bg-surface-1 p-1 shadow-lg outline-none select-none"
        >
          {/* User Info Header (Static, non-clickable) */}
          <div className="flex items-center gap-2.5 border-b border-border px-3 py-2.5">
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold text-foreground">
                {user?.display_name || user?.username || 'N/A'}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {user?.email || 'N/A'}
              </div>
            </div>
          </div>

          {user ? (
            <>
              <div className="px-3 py-2">
                <div className="text-xs font-medium text-muted-foreground">
                  Presence status
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-foreground">
                  <span
                    className={`size-2 rounded-full ${PRESENCE_STATUS_STYLES[user.presence_status]}`}
                  />
                  <span className="capitalize">
                    {user.presence_status.toLowerCase()}
                  </span>
                </div>
              </div>

              <div className="px-3 pt-1 pb-1 text-xs font-medium text-muted-foreground">
                Presence preference
              </div>
              <DropdownMenu.RadioGroup
                value={user.presence_preference}
                onValueChange={handlePresencePreferenceChange}
                aria-label="Presence preference"
              >
                {PRESENCE_PREFERENCE_OPTIONS.map((option) => (
                  <DropdownMenu.RadioItem
                    key={option.value}
                    value={option.value}
                    disabled={presencePreferenceMutation.isPending}
                    className="flex cursor-pointer items-center justify-between rounded-md px-5 py-1.5 text-xs text-foreground/85 outline-none transition-colors data-[highlighted]:bg-surface-2 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50"
                  >
                    <span>{option.label}</span>
                    <DropdownMenu.ItemIndicator>
                      <Check className="size-3.5 text-primary" />
                    </DropdownMenu.ItemIndicator>
                  </DropdownMenu.RadioItem>
                ))}
              </DropdownMenu.RadioGroup>

              <DropdownMenu.Separator className="my-1 h-px bg-border" />
            </>
          ) : null}

          {/* Theme Title */}
          <div className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground">
            Appearance
          </div>

          {/* Theme Toggle Item with Switch */}
          <DropdownMenu.Item
            onSelect={(e: Event) => {
              e.preventDefault();
              handleThemeToggle(!isDark);
            }}
            className="flex cursor-pointer items-center justify-between rounded-md px-3 py-2 text-xs text-foreground outline-none transition-colors hover:bg-surface-2 data-[highlighted]:bg-surface-2"
          >
            <div className="flex items-center gap-2">
              {isDark ? (
                <Moon className="size-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Sun className="size-3.5 text-amber" aria-hidden="true" />
              )}
              <span>Dark mode</span>
            </div>
            <Switch
              checked={isDark}
              onCheckedChange={(checked: boolean) => {
                handleThemeToggle(checked);
              }}
              onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                e.stopPropagation();
              }}
            />
          </DropdownMenu.Item>

          {/* Separator */}
          <DropdownMenu.Separator className="my-1 h-px bg-border" />

          {/* Logout sequence */}
          <DropdownMenu.Item
            onSelect={handleLogout}
            disabled={logoutMutation.isPending}
            className="flex cursor-pointer items-center gap-2 rounded-md border border-transparent px-3 py-2 text-xs font-medium text-critical outline-none transition-colors hover:bg-critical/10 data-[highlighted]:bg-critical/10"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            <span>Log out</span>
            {logoutMutation.isPending && (
              <span className="ml-auto text-xs opacity-70">Logging out…</span>
            )}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function isPresencePreference(value: string): value is IamPresencePreference {
  return PRESENCE_PREFERENCE_OPTIONS.some((option) => option.value === value);
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }

  return fallback;
}
