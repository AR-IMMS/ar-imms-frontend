'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/auth/use-auth';
import type { IamRoleCode } from '@/types/iam';

export default function ForbiddenPage() {
  const { user } = useAuth();
  const returnHref = user ? getRoleHomePath(user.role) : '/login';

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-6 py-12 text-foreground">
      <section className="panel w-full max-w-lg space-y-2 p-8 text-center">
        <p className="label-mono text-xs text-critical">403 // FORBIDDEN</p>
        <h1 className="title-display text-2xl">Access denied</h1>
        <p className="py-5 text-md text-muted-foreground">
          You do not have permission to access this page.
        </p>
        <Link
          href={returnHref}
          className="inline-flex rounded-md bg-cyan px-4 py-2 mt-3 text-xs font-semibold text-primary-foreground transition hover:bg-cyan/90"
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
