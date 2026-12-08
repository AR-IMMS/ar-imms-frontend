'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { KeyRound, LoaderCircle, TriangleAlert } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import {
  useChangePasswordMutation,
  useLogoutMutation,
} from '@/hooks/auth/use-auth-mutation';
import { useAuth } from '@/hooks/auth/use-auth';
import type { IamChangePasswordRequest } from '@/types/iam';
import { PasswordField } from '@/components/common/password-field';

interface ChangePasswordFormValues {
  newPassword: string;
  confirmPassword: string;
}

const changePasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(12, 'Use at least 12 characters for your new password'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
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

export function ChangePasswordPage() {
  const router = useRouter();
  const { hasHydrated, isAuthenticated, mustChangePassword } = useAuth();
  const changePasswordMutation = useChangePasswordMutation();
  const logoutMutation = useLogoutMutation();
  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
    mode: 'onSubmit',
  });

  useEffect(() => {
    if (hasHydrated && !isAuthenticated) {
      router.replace('/login');
    }
  }, [hasHydrated, isAuthenticated, router]);

  function onSubmit(values: ChangePasswordFormValues) {
    const payload: IamChangePasswordRequest = {
      new_password: values.newPassword,
    };

    changePasswordMutation.mutate(payload, {
      onSettled: () => form.reset(),
    });
  }

  if (!hasHydrated || !isAuthenticated || !mustChangePassword) {
    return <div className="min-h-dvh bg-background" aria-hidden="true" />;
  }

  return (
    <main className="blueprint-grid flex min-h-dvh items-center justify-center bg-background px-6 py-12 text-foreground">
      <section className="w-full max-w-md space-y-6 rounded-xl border border-border bg-surface-1 p-6 shadow-sm md:p-8">
        <div className="flex items-start gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-surface-2 text-primary">
            <KeyRound className="size-4" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Change your password
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              A password update is required before you can continue. Use at
              least 12 characters.
            </p>
          </div>
        </div>

        <form
          className="space-y-4"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="space-y-1.5">
            <PasswordField
              id="new-password"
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
              id="confirm-password"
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

          {changePasswordMutation.error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-critical/30 bg-critical/10 p-3 text-xs text-critical"
            >
              <TriangleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{changePasswordMutation.error.message}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={changePasswordMutation.isPending}
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            {changePasswordMutation.isPending ? (
              <>
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                <span>Updating password…</span>
              </>
            ) : (
              'Update password'
            )}
          </button>
        </form>

        <div className="border-t border-border pt-4">
          <button
            type="button"
            disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
            className="h-9 w-full cursor-pointer rounded-lg text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            Sign out instead
          </button>
        </div>
      </section>
    </main>
  );
}
