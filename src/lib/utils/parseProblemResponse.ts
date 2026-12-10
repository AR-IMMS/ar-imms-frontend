import {
  ApiError,
  ErrorResponse,
  FieldError,
  ValidationErrorCode,
} from '@/types/api';

export default function parseProblemResponse(
  value: unknown,
  status: number
): ErrorResponse | null {
  if (!isRecord(value)) {
    return null;
  }

  return {
    type: typeof value.type === 'string' ? value.type : 'about:blank',
    title:
      typeof value.title === 'string' ? value.title : 'An API request failed',
    status:
      typeof value.status === 'number' && Number.isInteger(value.status)
        ? value.status
        : status,
    detail:
      typeof value.detail === 'string'
        ? value.detail
        : typeof value.message === 'string'
          ? value.message
          : 'The API request failed.',
    instance: typeof value.instance === 'string' ? value.instance : '',
    code: typeof value.code === 'string' ? value.code : 'UNKNOWN_ERROR',
    request_id:
      typeof value.request_id === 'string'
        ? value.request_id
        : typeof value.requestId === 'string'
          ? value.requestId
          : '',
    trace_id: typeof value.trace_id === 'string' ? value.trace_id : undefined,
    operation_id:
      typeof value.operation_id === 'string'
        ? value.operation_id
        : typeof value.operationId === 'string'
          ? value.operationId
          : undefined,
    branchTag:
      typeof value.branchTag === 'string' ? value.branchTag : undefined,
    fallback: typeof value.fallback === 'string' ? value.fallback : undefined,
    errors: parseFieldErrors(value.errors),
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isApiError(value: unknown): value is ApiError {
  return (
    isRecord(value) &&
    typeof value.status === 'number' &&
    typeof value.code === 'string' &&
    typeof value.message === 'string'
  );
}

function parseFieldErrors(value: unknown): FieldError[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const errors = value.flatMap((item): FieldError[] => {
    if (!isRecord(item) || !isValidationErrorCode(item.code)) {
      return [];
    }

    if (!Array.isArray(item.field) || typeof item.message !== 'string') {
      return [];
    }

    const field = item.field.filter(
      (segment): segment is string | number =>
        typeof segment === 'string' ||
        (typeof segment === 'number' &&
          Number.isInteger(segment) &&
          segment >= 0)
    );

    return [{ field, code: item.code, message: item.message }];
  });

  return errors.length > 0 ? errors : undefined;
}

function isValidationErrorCode(value: unknown): value is ValidationErrorCode {
  return (
    typeof value === 'string' &&
    [
      'INVALID_TYPE',
      'INVALID_FORMAT',
      'OUT_OF_RANGE',
      'UNKNOWN_FIELD',
      'INVALID_VALUE',
    ].includes(value)
  );
}
