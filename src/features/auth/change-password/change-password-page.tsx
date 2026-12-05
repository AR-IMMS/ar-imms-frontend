'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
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
    return <div className="min-h-dvh bg-(--background)" aria-hidden="true" />;
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-(--background) px-6 py-12 text-foreground">
      <section className="w-full max-w-md space-y-6 rounded-2xl border border-border bg-card/70 p-6 shadow-2xl backdrop-blur-xl md:p-8">
        <div className="space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan">
            Account security
          </p>
          <h1 className="text-2xl font-bold">Change your password</h1>
          <p className="text-sm leading-6 text-muted-foreground">
            A password update is required before you can continue.
          </p>
        </div>

        <form
          className="space-y-4"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="space-y-2">
            <PasswordField
              id="new-password"
              label="New password"
              autoComplete="new-password"
              className="h-11 w-full rounded-lg border border-border bg-background/60 px-3.5 pr-11 text-sm outline-none transition focus:border-cyan/50 focus:ring-1 focus:ring-cyan/20"
              labelClassName="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
              {...form.register('newPassword')}
            />
            {form.formState.errors.newPassword?.message ? (
              <p role="alert" className="text-xs text-rose-400">
                {form.formState.errors.newPassword.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <PasswordField
              id="confirm-password"
              label="Confirm new password"
              autoComplete="new-password"
              className="h-11 w-full rounded-lg border border-border bg-background/60 px-3.5 pr-11 text-sm outline-none transition focus:border-cyan/50 focus:ring-1 focus:ring-cyan/20"
              labelClassName="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
              {...form.register('confirmPassword')}
            />
            {form.formState.errors.confirmPassword?.message ? (
              <p role="alert" className="text-xs text-rose-400">
                {form.formState.errors.confirmPassword.message}
              </p>
            ) : null}
          </div>

          {changePasswordMutation.error ? (
            <p role="alert" className="text-sm text-rose-400">
              {changePasswordMutation.error.message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={changePasswordMutation.isPending}
            className="h-11 w-full rounded-lg bg-cyan px-4 font-mono text-xs font-bold uppercase tracking-wider text-primary-foreground transition hover:bg-cyan/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {changePasswordMutation.isPending
              ? 'Updating password...'
              : 'Update password'}
          </button>
        </form>

        <button
          type="button"
          disabled={logoutMutation.isPending}
          onClick={() => logoutMutation.mutate()}
          className="w-full py-2 text-sm text-muted-foreground transition hover:text-foreground disabled:opacity-50"
        >
          Sign out instead
        </button>
      </section>
    </main>
  );
}
