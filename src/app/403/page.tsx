'use client';

import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/hooks/auth/use-auth';
import type { IamRoleCode } from '@/types/iam';

export default function ForbiddenPage() {
  const { user } = useAuth();
  const returnHref = user ? getRoleHomePath(user.role) : '/login';

  return (
    <main className="blueprint-grid flex min-h-dvh items-center justify-center bg-background px-6 py-12 text-foreground">
      <section className="w-full max-w-md space-y-5 rounded-xl border border-border bg-surface-1 p-8 text-center shadow-sm">
        <div className="mx-auto grid size-11 place-items-center rounded-lg border border-critical/30 bg-critical/10 text-critical">
          <ShieldAlert className="size-5" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <div className="font-mono text-xs font-semibold tabular-nums text-critical">
            HTTP 403
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Access denied
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            You do not have permission to access this page.
          </p>
        </div>
        <Link
          href={returnHref}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Return to home
        </Link>
      </section>
    </main>
  );
}

function getRoleHomePath(role: IamRoleCode): string {
  switch (role) {
    case 'TECHNICIAN':
      return '/tickets/me';
    case 'IT_ADMIN':
      return '/users';
    case 'OPERATOR':
      return '/assets';
  }
}
