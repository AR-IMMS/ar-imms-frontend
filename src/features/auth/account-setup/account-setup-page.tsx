'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  TriangleAlert,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { PasswordField } from '@/components/common/password-field';
import { useAccountSetupMutation } from '@/hooks/auth/use-account-setup-mutation';

const accountSetupSchema = z
  .object({
    newPassword: z
      .string()
      .min(12, 'Use at least 12 characters for your password')
      .max(256, 'Password must be at most 256 characters'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .superRefine((values, context) => {
    if (values.newPassword !== values.confirmPassword) {
      context.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Passwords do not match',
      });
    }
  });

type AccountSetupFormValues = z.infer<typeof accountSetupSchema>;

export default function AccountSetupPage() {
  const [token, setToken] = useState<string | null>(null);
  const [tokenResolved, setTokenResolved] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);
  const mutation = useAccountSetupMutation();
  const form = useForm<AccountSetupFormValues>({
    resolver: zodResolver(accountSetupSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
    mode: 'onSubmit',
  });

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      const url = new URL(window.location.href);
      setToken(url.searchParams.get('token'));
      if (url.searchParams.has('token')) {
        url.searchParams.delete('token');
        window.history.replaceState(
          window.history.state,
          '',
          `${url.pathname}${url.search}${url.hash}`
        );
      }
      setTokenResolved(true);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    if (retryAt === null) return;

    const intervalId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(intervalId);
  }, [retryAt]);

  const retrySeconds =
    retryAt === null ? 0 : Math.max(0, Math.ceil((retryAt - now) / 1000));

  function onSubmit(values: AccountSetupFormValues) {
    if (!token || retrySeconds > 0) return;

    mutation.mutate(
      { token, new_password: values.newPassword },
      {
        onSuccess: (result) => {
          if (result.changed) {
            setCompleted(true);
            setToken(null);
            form.reset();
          }
        },
        onError: (error: unknown) => {
          const retryAfter = getApiErrorRetryAfter(error);
          const retryTimestamp = getRetryTimestamp(retryAfter);
          if (getApiErrorStatus(error) === 429 && retryTimestamp !== null) {
            setRetryAt(retryTimestamp);
            setNow(Date.now());
          }
        },
      }
    );
  }

  const errorMessage = getAccountSetupErrorMessage(
    mutation.error,
    retrySeconds
  );

  return (
    <main className="blueprint-grid flex min-h-dvh items-center justify-center bg-background px-6 py-12 text-foreground">
      <section className="w-full max-w-md space-y-6 rounded-xl border border-border bg-surface-1 p-6 shadow-sm md:p-8">
        <div className="flex items-start gap-3">
          <div
            className={`grid size-9 shrink-0 place-items-center rounded-md border ${
              completed
                ? 'border-neon-green/35 bg-neon-green/10 text-neon-green'
                : 'border-border bg-surface-2 text-primary'
            }`}
          >
            {completed ? (
              <CheckCircle2 className="size-4" aria-hidden="true" />
            ) : (
              <KeyRound className="size-4" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {completed ? 'Account setup complete' : 'Set your password'}
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {completed
                ? 'Your password has been set. Sign in to continue.'
                : 'Choose a password to finish setting up your account.'}
            </p>
          </div>
        </div>

        {!tokenResolved ? (
          <div
            role="status"
            aria-busy="true"
            className="flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3.5 py-3 text-xs text-muted-foreground"
          >
            <LoaderCircle
              className="size-4 shrink-0 animate-spin text-primary"
              aria-hidden="true"
            />
            <span>Loading account setup…</span>
          </div>
        ) : completed ? (
          <Link
            href="/login"
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Continue to sign in
          </Link>
        ) : !token ? (
          <div className="space-y-4">
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-critical/30 bg-critical/10 p-3.5 text-xs text-critical"
            >
              <TriangleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                This account setup link is missing or invalid. Ask your
                administrator to resend the setup email.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-md px-2 text-xs font-medium text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Go to sign in
            </Link>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
          >
            <div className="space-y-1.5">
              <PasswordField
                id="account-setup-password"
                label="New password"
                autoComplete="new-password"
                {...form.register('newPassword')}
              />
              {form.formState.errors.newPassword?.message ? (
                <p
                  role="alert"
                  className="flex items-center gap-1.5 text-xs text-critical"
                >
                  <TriangleAlert
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {form.formState.errors.newPassword.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <PasswordField
                id="account-setup-confirm-password"
                label="Confirm new password"
                autoComplete="new-password"
                {...form.register('confirmPassword')}
              />
              {form.formState.errors.confirmPassword?.message ? (
                <p
                  role="alert"
                  className="flex items-center gap-1.5 text-xs text-critical"
                >
                  <TriangleAlert
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {form.formState.errors.confirmPassword.message}
                </p>
              ) : null}
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-critical/30 bg-critical/10 p-3 text-xs text-critical"
              >
                <TriangleAlert
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            <p className="text-xs text-muted-foreground">
              Use 12 to 256 characters.
            </p>
            <button
              type="submit"
              disabled={mutation.isPending || retrySeconds > 0}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {mutation.isPending ? (
                <>
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Setting password…</span>
                </>
              ) : retrySeconds > 0 ? (
                `Try again in ${retrySeconds}s`
              ) : (
                'Set password'
              )}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

function getApiErrorStatus(error: unknown): number | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number'
  ) {
    return error.status;
  }

  return null;
}

function getApiErrorRetryAfter(error: unknown): string | undefined {
  if (
    typeof error === 'object' &&
    error !== null &&
    'retryAfter' in error &&
    typeof error.retryAfter === 'string'
  ) {
    return error.retryAfter;
  }

  return undefined;
}

function getRetryTimestamp(retryAfter: string | undefined): number | null {
  if (!retryAfter) return null;

  const seconds = Number(retryAfter);
  const timestamp = Number.isFinite(seconds)
    ? Date.now() + seconds * 1000
    : Date.parse(retryAfter);

  return Number.isFinite(timestamp) ? timestamp : null;
}

function getAccountSetupErrorMessage(
  error: unknown,
  retrySeconds: number
): string | null {
  if (!error) return null;

  switch (getApiErrorStatus(error)) {
    case 400:
      return 'This setup link is invalid or has expired. Ask your administrator to resend it.';
    case 409:
      return 'The account changed before setup could finish. Ask your administrator to resend the setup email.';
    case 429:
      return retrySeconds > 0
        ? `Too many setup attempts. Please wait ${retrySeconds} seconds before trying again.`
        : 'Too many setup attempts. Please wait before trying again.';
    case 503:
      return 'Account setup is temporarily unavailable. Please try again later.';
    default:
      return 'Unable to set your password. Please try again.';
  }
}
