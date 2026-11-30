'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm, type UseFormRegisterReturn } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import {
  useChangePasswordMutation,
  useLogoutMutation,
} from '@/hooks/auth/use-auth-mutation';
import { useAuth } from '@/hooks/auth/use-auth';
import type { IamChangePasswordRequest } from '@/types/iam';

interface ChangePasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

function createPasswordSchema(mustChangePassword: boolean) {
  return z
    .object({
      currentPassword: z.string(),
      newPassword: z
        .string()
        .min(12, 'Use at least 12 characters for your new password'),
      confirmPassword: z.string().min(1, 'Confirm your new password'),
    })
    .superRefine((values, context) => {
      if (!mustChangePassword && values.currentPassword.length === 0) {
        context.addIssue({
          code: 'custom',
          path: ['currentPassword'],
          message: 'Enter your current password',
        });
      }

      if (values.newPassword !== values.confirmPassword) {
        context.addIssue({
          code: 'custom',
          path: ['confirmPassword'],
          message: 'Passwords do not match',
        });
      }
    });
}

export function ChangePasswordPage() {
  const router = useRouter();
  const { hasHydrated, isAuthenticated, mustChangePassword } = useAuth();
  const changePasswordMutation = useChangePasswordMutation();
  const logoutMutation = useLogoutMutation();
  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(createPasswordSchema(mustChangePassword)),
    defaultValues: {
      currentPassword: '',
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
      ...(mustChangePassword
        ? {}
        : { current_password: values.currentPassword }),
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
          {!mustChangePassword ? (
            <PasswordField
              id="current-password"
              label="Current password"
              autoComplete="current-password"
              register={form.register('currentPassword')}
              error={form.formState.errors.currentPassword?.message}
            />
          ) : null}
          <PasswordField
            id="new-password"
            label="New password"
            autoComplete="new-password"
            register={form.register('newPassword')}
            error={form.formState.errors.newPassword?.message}
          />
          <PasswordField
            id="confirm-password"
            label="Confirm new password"
            autoComplete="new-password"
            register={form.register('confirmPassword')}
            error={form.formState.errors.confirmPassword?.message}
          />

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

function PasswordField({
  id,
  label,
  autoComplete,
  register,
  error,
}: {
  id: string;
  label: string;
  autoComplete: 'current-password' | 'new-password';
  register: UseFormRegisterReturn;
  error?: string;
}) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
      >
        {label}
      </label>
      <input
        id={id}
        type="password"
        autoComplete={autoComplete}
        className="h-11 w-full rounded-lg border border-border bg-background/60 px-3.5 text-sm outline-none transition focus:border-cyan/50 focus:ring-1 focus:ring-cyan/20"
        {...register}
      />
      {error ? (
        <p role="alert" className="text-xs text-rose-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
