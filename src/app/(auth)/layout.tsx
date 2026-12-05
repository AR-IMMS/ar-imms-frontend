'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/auth/use-auth';

export default function AuthLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { hasHydrated, isAuthenticated, mustChangePassword, user } = useAuth();

  useEffect(() => {
    if (hasHydrated && isAuthenticated) {
      const target = mustChangePassword
        ? '/change-password'
        : user?.role === 'TECHNICIAN'
          ? '/tickets/me'
          : user?.role === 'IT_ADMIN'
            ? 'users'
            : '/assets';
      if (pathname !== target) {
        router.replace(target);
      }
    }
  }, [
    hasHydrated,
    isAuthenticated,
    mustChangePassword,
    pathname,
    router,
    user?.role,
  ]);

  if (!hasHydrated) {
    return <div className="min-h-dvh bg-(--background)" aria-hidden="true" />;
  }

  if (
    isAuthenticated &&
    !(mustChangePassword && pathname === '/change-password')
  ) {
    return <div className="min-h-dvh bg-(--background)" aria-hidden="true" />;
  }

  return <>{children}</>;
}
