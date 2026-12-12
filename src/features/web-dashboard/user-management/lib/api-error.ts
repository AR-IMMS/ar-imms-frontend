import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FieldError } from '@/types/api';

export function getIamErrorMessage(error: unknown, fallback: string): string {
  if (!isApiError(error)) {
    return fallback;
  }

  if (error.status === 401) {
    return 'Your session has expired. Sign in again to continue.';
  }
  if (error.status === 403) {
    return 'You do not have permission to perform this action.';
  }
  if (error.status === 404) {
    return 'This user is no longer available. The latest user state has been reloaded.';
  }
  if (error.status === 409) {
    return 'This change conflicts with the latest IAM state. Review the refreshed user before trying again.';
  }
  if (error.status === 429) {
    return 'Too many requests. Wait a moment and try again.';
  }
  if (error.status === 503) {
    return 'Email service is temporarily unavailable. Please try again later.';
  }

  return error.message || fallback;
}

export function getResendSetupEmailErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (isApiError(error) && error.status === 404) {
    return 'This account is no longer eligible for an account setup email. The latest user state has been reloaded.';
  }

  return getIamErrorMessage(error, fallback);
}

export function getDeleteUserErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (isApiError(error) && error.status === 409) {
    return 'This user cannot be deleted because the request would remove your own account or the last active IT Admin. Ensure another IT Admin is active and try again.';
  }

  return getIamErrorMessage(error, fallback);
}

export function getIamFieldError(
  error: unknown,
  fieldName: string
): string | undefined {
  if (!isApiError(error) || !Array.isArray(error.errors)) {
    return undefined;
  }

  const fieldError = error.errors.find(
    (item: FieldError) => item.field[0] === fieldName
  );
  return fieldError?.message;
}
