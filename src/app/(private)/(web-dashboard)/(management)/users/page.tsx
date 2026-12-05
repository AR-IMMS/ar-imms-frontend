'use client';

import Header from '@/components/layout/web-dashboard/header';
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
    <div className="flex flex-col gap-6 p-6">
      <Header
        eyebrow="ADMIN // IDENTITY CONTROL"
        title="User Management"
        actions={
          canManageUsers ? (
            <button
              type="button"
              onClick={() => setAddUserOpen(true)}
              className="rounded-lg px-3 py-2 text-xs label-mono bg-gradient-to-r from-cyan to-electric text-primary-foreground light:text-destructive-foreground light:font-bold hover:shadow-[0_0_20px_rgba(0,209,255,0.4)] transition inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="size-3.5" /> Add User
            </button>
          ) : null
        }
      />

      {canReadUsers ? (
        <UserListContainer />
      ) : (
        <p role="alert" className="panel p-6 text-sm text-muted-foreground">
          You do not have permission to view user management.
        </p>
      )}

      {canManageUsers && addUserOpen ? (
        <AddUserModal onClose={() => setAddUserOpen(false)} />
      ) : null}
    </div>
  );
}
