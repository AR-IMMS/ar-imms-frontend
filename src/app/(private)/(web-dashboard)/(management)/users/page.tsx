'use client';

import UserListContainer from '@/features/web-dashboard/user-management/user-list-container';
import AddUserModal from '@/features/web-dashboard/user-management/add-user-modal';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/hooks/auth/use-auth';
import { hasPermission } from '@/lib/auth/auth-permissions';

export default function UserManagementPage() {
  const [addUserOpen, setAddUserOpen] = useState(false);
  const { user } = useAuth();
  const canReadUsers = hasPermission(user, 'user:read');
  const canManageUsers = canReadUsers && hasPermission(user, 'user:manage');

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
        <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
          User Management
        </h1>

        {canManageUsers ? (
          <button
            type="button"
            onClick={() => setAddUserOpen(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Add User</span>
          </button>
        ) : null}
      </header>

      <div className="custom-scrollbar flex-1 min-h-0 space-y-4 overflow-y-auto p-5">
        {canReadUsers ? (
          <UserListContainer />
        ) : (
          <p
            role="alert"
            className="rounded-lg border border-border bg-surface-1 p-6 text-sm text-muted-foreground"
          >
            You do not have permission to view user management.
          </p>
        )}
      </div>

      {canManageUsers && addUserOpen ? (
        <AddUserModal onClose={() => setAddUserOpen(false)} />
      ) : null}
    </div>
  );
}
