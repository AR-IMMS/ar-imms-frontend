import type { ApiError, FieldError } from '@/types/api';

function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    typeof value.status === 'number' &&
    'code' in value &&
    typeof value.code === 'string' &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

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

  return error.message || fallback;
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
