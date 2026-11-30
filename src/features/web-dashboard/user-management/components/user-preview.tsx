'use client';

import { ShieldCheck } from 'lucide-react';
import type { IamRoleCatalogEntry } from '@/types/iam';
import { ROLE_COLORS } from '../lib/constant';
import { Avatar } from '@/components/common/avatar';

interface UserPreviewProps {
  displayName: string;
  username: string;
  email: string;
  selectedRole: IamRoleCatalogEntry | null;
}

export default function UserPreview({
  displayName,
  username,
  email,
  selectedRole,
}: UserPreviewProps) {
  return (
    <div className="hidden flex-col bg-surface-2/55 p-6 md:col-span-5 md:flex">
      <div className="label-mono text-[10px] text-cyan-ice tracking-wider">
        {'// ACCOUNT PREVIEW'}
      </div>
      <h3 className="title-display mt-1 text-sm text-foreground">New User</h3>

      <div className="panel mt-6 flex flex-col items-center bg-surface-1/90 p-5 shadow-lg border-border">
        <Avatar
          fullName={displayName.trim() || username.trim() || 'New User'}
          variant="circle"
        />
        <div className="mt-4 text-center">
          <h4 className="title-display text-sm text-foreground">
            {displayName.trim() || 'Display name not set'}
          </h4>
          <p className="font-mono text-[11px] text-muted-foreground mt-0.5">
            {username.trim() ? `@${username.trim()}` : 'Username not set'}
          </p>
        </div>
        <div className="my-4 h-px w-full bg-border" />
        <div className="w-full font-mono text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground text-[10px] uppercase">
              Email
            </span>
            <span className="truncate text-right text-[11px] text-foreground">
              {email.trim() || '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <div className="label-mono text-[9px] text-muted-foreground mb-2">
          Assigned Role
        </div>
        {selectedRole ? (
          <div
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[9px] ${ROLE_COLORS[selectedRole.code]}`}
          >
            <ShieldCheck className="size-2.5 shrink-0" />
            {selectedRole.code.replace(/_/g, ' ')}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border p-4 text-center font-mono text-[10px] text-muted-foreground">
            Select a role from the IAM catalog.
          </div>
        )}
        {selectedRole ? (
          <p className="mt-2 font-mono text-[10px] leading-relaxed text-muted-foreground">
            {selectedRole.description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
