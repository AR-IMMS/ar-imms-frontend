'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  Hexagon,
  KeyRound,
  LoaderCircle,
  TriangleAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useLoginMutation } from '@/hooks/auth/use-auth-mutation';
import { useAuth } from '@/hooks/auth/use-auth';
import { authService } from '@/services/identity/auth-service';
import type { IamLoginRequest, IamSsoProvider } from '@/types/iam';
import { PasswordField } from '@/components/common/password-field';

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Please enter your email or username'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const LOGIN_COPY = {
  brand: 'AR-IMMS',
  brandRole: 'Command Center',
  title: 'Infrastructure Monitoring & Maintenance System',
  subtitle:
    'Live rack & node telemetry paired with spatial AR maintenance workflows for operators and field technicians.',
  primaryCta: 'Sign in',
} as const;

const CAPABILITY_RAIL = [
  {
    label: 'Monitoring',
    value: 'Real-time cluster telemetry and threshold diagnostics',
  },
  {
    label: 'Topology',
    value: 'Room floor plans from racks down to individual U-slots',
  },
  {
    label: 'AR Operations',
    value: 'Guided maintenance tickets and QR asset resolution',
  },
] as const;

export function LoginPage() {
  const loginMutation = useLoginMutation();
  const { sessionRestoreError } = useAuth();
  const [ssoProviders, setSsoProviders] = useState<IamSsoProvider[]>([]);
  const [startingSsoId, setStartingSsoId] = useState<string | null>(null);
  const [ssoError, setSsoError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    authService
      .listSsoProviders()
      .then((res) => {
        const list =
          (
            res as unknown as {
              data?: { providers?: IamSsoProvider[] };
              providers?: IamSsoProvider[];
            }
          )?.data?.providers ??
          res.providers ??
          [];
        if (active) setSsoProviders(list);
      })
      .catch(() => {
        // Gracefully hide SSO buttons when unconfigured or offline.
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSsoSignIn(providerId: string) {
    setStartingSsoId(providerId);
    setSsoError(null);
    try {
      const res = await authService.startOidcLogin(providerId);
      const data =
        (
          res as unknown as {
            data?: { authorization_url?: string };
            authorization_url?: string;
          }
        )?.data ?? res;
      if (!data.authorization_url) {
        throw new Error('SSO authorization URL was not returned.');
      }
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem('ar-imms:sso:provider', providerId);
        window.location.assign(data.authorization_url);
      }
    } catch (error) {
      setSsoError(
        error instanceof Error ? error.message : 'Unable to start SSO sign-in.'
      );
      setStartingSsoId(null);
    }
  }

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
    mode: 'onSubmit',
  });

  function onSubmit(values: LoginFormValues) {
    const payload: IamLoginRequest = {
      identifier: values.identifier,
      password: values.password,
    };

    loginMutation.mutate(payload);
  }

  return (
    <main className="blueprint-grid flex min-h-dvh items-center justify-center bg-background px-6 py-10 text-foreground md:px-10 md:py-14">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        {/* Left column: System context & capabilities */}
        <section className="flex flex-col justify-between gap-10 lg:min-h-[460px]">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="grid size-9 place-items-center rounded-md border border-border bg-surface-1 shadow-xs">
                <Hexagon className="size-4 text-primary" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold tracking-tight text-foreground">
                  {LOGIN_COPY.brand}
                </div>
                <div className="text-xs text-muted-foreground">
                  {LOGIN_COPY.brandRole}
                </div>
              </div>
            </div>

            <div className="max-w-xl space-y-4">
              <h1 className="text-3xl font-semibold leading-tight tracking-tight text-foreground text-balance md:text-4xl">
                {LOGIN_COPY.title}
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-muted-foreground text-pretty md:text-base">
                {LOGIN_COPY.subtitle}
              </p>
            </div>
          </div>

          <div className="grid max-w-xl grid-cols-1 gap-5 border-t border-border pt-6 sm:grid-cols-3">
            {CAPABILITY_RAIL.map((item) => (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-1.5 shrink-0 rounded-full bg-primary"
                  />
                  <p className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
                    {item.label}
                  </p>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Right column: Sign-in card */}
        <section
          aria-labelledby="login-heading"
          className="w-full max-w-md justify-self-center lg:justify-self-end"
        >
          <div className="space-y-6 rounded-xl border border-border bg-surface-1 p-6 shadow-sm md:p-8">
            <div className="space-y-1.5">
              <h2
                id="login-heading"
                className="text-xl font-semibold tracking-tight text-foreground"
              >
                Sign in
              </h2>
              <p className="text-xs text-muted-foreground">
                Enter your operator or administrator credentials.
              </p>
            </div>

            <form
              className="space-y-4"
              onSubmit={form.handleSubmit(onSubmit)}
              noValidate
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="identifier"
                  className="block text-xs font-medium text-foreground"
                >
                  Email or username
                </label>
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  spellCheck={false}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                  placeholder="operator@ar-imms.local"
                  {...form.register('identifier')}
                />
                {form.formState.errors.identifier ? (
                  <p
                    role="alert"
                    className="flex items-center gap-1.5 text-xs text-critical"
                  >
                    <TriangleAlert
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    {form.formState.errors.identifier.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <PasswordField
                  id="password"
                  label="Password"
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  {...form.register('password')}
                />
                {form.formState.errors.password ? (
                  <p
                    role="alert"
                    className="flex items-center gap-1.5 text-xs text-critical"
                  >
                    <TriangleAlert
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    {form.formState.errors.password.message}
                  </p>
                ) : null}
              </div>

              {loginMutation.error || sessionRestoreError || ssoError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-critical/30 bg-critical/10 p-3 text-xs text-critical"
                >
                  <TriangleAlert
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="font-semibold">Authorization error</div>
                    <p className="mt-0.5 leading-relaxed text-critical/90">
                      {loginMutation.error?.message ??
                        ssoError ??
                        sessionRestoreError}
                    </p>
                  </div>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loginMutation.isPending || startingSsoId !== null}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loginMutation.isPending ? (
                  <>
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Signing in…</span>
                  </>
                ) : (
                  <>
                    <span>{LOGIN_COPY.primaryCta}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            {ssoProviders.length > 0 ? (
              <div className="space-y-3 border-t border-border pt-4">
                <div className="text-center text-xs text-muted-foreground">
                  Or continue with enterprise SSO
                </div>
                <div className="space-y-2">
                  {ssoProviders.map((provider) => (
                    <button
                      key={provider.id}
                      type="button"
                      disabled={startingSsoId !== null}
                      onClick={() => void handleSsoSignIn(provider.id)}
                      className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    >
                      <KeyRound className="size-3.5" aria-hidden="true" />
                      <span>
                        {startingSsoId === provider.id
                          ? 'Redirecting…'
                          : `Sign in with ${provider.display_name}`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
