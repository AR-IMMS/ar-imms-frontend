'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { LoaderCircle, TriangleAlert } from 'lucide-react';
import { authService } from '@/services/identity/auth-service';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { useAuthStore } from '@/stores/auth-store';

function OidcCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  const code = searchParams.get('code')?.trim() ?? '';
  const state = searchParams.get('state')?.trim() ?? '';
  const providerIdParam = searchParams.get('provider')?.trim() ?? '';
  const storedProvider =
    typeof window !== 'undefined'
      ? window.sessionStorage.getItem('ar-imms:sso:provider')
      : null;
  const resolvedProviderId = providerIdParam || storedProvider || '';
  const missingParamsError =
    !code || !state || !resolvedProviderId
      ? 'Missing OIDC authorization code, state, or provider.'
      : null;
  const displayError = missingParamsError ?? error;

  useEffect(() => {
    if (!code || !state || !resolvedProviderId) {
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await authService.completeOidcCallback(resolvedProviderId, {
          code,
          state,
        });
        if (cancelled) return;
        useAuthStore.getState().setNativeSession(res.data);
        const principal = await authService.getCurrentPrincipal();
        if (cancelled) return;
        queryClient.setQueryData(queryKeys.auth.currentUser(), principal.data);
        useAuthStore.getState().setUser(principal.data);
        if (typeof window !== 'undefined') {
          window.sessionStorage.removeItem('ar-imms:sso:provider');
        }
        router.replace('/');
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'SSO authentication callback failed.'
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, resolvedProviderId, router, state]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6 text-foreground">
      <div className="w-full max-w-md rounded-xl border border-border bg-surface-1 p-6 text-center shadow-sm">
        {displayError ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 text-sm font-semibold text-critical">
              <TriangleAlert className="size-4" aria-hidden="true" />
              <span>SSO Sign-in Failed</span>
            </div>
            <p className="text-xs text-muted-foreground">{displayError}</p>
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground"
            >
              Back to Sign in
            </Link>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            <span>Completing SSO sign-in…</span>
          </div>
        )}
      </div>
    </main>
  );
}

export default function OidcCallbackPage() {
  return (
    <Suspense fallback={null}>
      <OidcCallbackInner />
    </Suspense>
  );
}
