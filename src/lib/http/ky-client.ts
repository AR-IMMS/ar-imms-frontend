import ky, { HTTPError } from 'ky';
import { AUTH_HEADERS } from '@/types/api';
import { IAM_API_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import { handleAuthError } from '../auth/auth-handlers';
import { useAuthStore } from '@/stores/auth-store';
import type { ApiError, ErrorResponse } from '@/types/api';
import { clearAuthState } from '@/lib/auth/browser-session';
import parseProblemResponse from '../utils/parseProblemResponse';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';
const DEFAULT_TIMEOUT = 15_000;

export const kyClient = ky.create({
  prefix: API_URL,
  timeout: DEFAULT_TIMEOUT,
  retry: {
    limit: 2,
    methods: ['get', 'put', 'delete', 'head'],
    statusCodes: [408, 429, 500, 502, 503, 504],
  },
  hooks: {
    beforeRequest: [
      ({ request, options }) => {
        if (!options.context.core && !request.headers.has('X-Request-Id')) {
          request.headers.set('X-Request-Id', createRequestId());
        }
        if (!options.context.core && !request.headers.has('Traceparent')) {
          request.headers.set('Traceparent', createTraceparent());
        }

        // Kiểm tra xem request này có yêu cầu bỏ qua việc tiêm token không
        if (request.headers.has(AUTH_HEADERS.SKIP_AUTH_INJECTION)) {
          request.headers.delete(AUTH_HEADERS.SKIP_AUTH_INJECTION);
          request.headers.delete(AUTH_HEADERS.SKIP_AUTH_REFRESH);
          return;
        }

        if (typeof window !== 'undefined') {
          const token = useAuthStore.getState().accessToken;
          if (token && !request.headers.has('Authorization')) {
            request.headers.set('Authorization', `Bearer ${token}`);
          }
        }
      },
    ],
    afterResponse: [
      async ({ request, response, options, retryCount }) => {
        const shouldSkipAuthRefresh =
          request.headers.has(AUTH_HEADERS.SKIP_AUTH_REFRESH) ||
          isNativeTokenEndpoint(request.url);

        const contentType = response.headers.get('content-type');
        let problemResponse: ErrorResponse | null = null;

        if (
          contentType?.includes('application/problem+json') ||
          contentType?.includes('application/json')
        ) {
          try {
            problemResponse = parseProblemResponse(
              await response.clone().json(),
              response.status
            );
          } catch {
            problemResponse = null;
          }
        }

        if (!response.ok) {
          const apiError = toApiError(problemResponse, response);

          if (response.status === 401 && !shouldSkipAuthRefresh) {
            if (options.context.core && retryCount > 0) {
              clearAuthState();
              throw apiError;
            }

            const newToken = await handleAuthError(apiError);
            const newRequest = request.clone();
            newRequest.headers.set('Authorization', `Bearer ${newToken}`);

            if (options.context.core) {
              return ky.retry({ request: newRequest });
            }

            try {
              return await ky(newRequest);
            } catch (retryError: unknown) {
              if (
                retryError instanceof HTTPError &&
                retryError.response.status === 401
              ) {
                clearAuthState();
              }
              throw retryError;
            }
          }

          throw apiError;
        }
        return response;
      },
    ],
  },
});

function isNativeTokenEndpoint(requestUrl: string): boolean {
  const pathname = new URL(requestUrl).pathname;
  return [
    IAM_API_ENDPOINTS.NATIVE_LOGIN,
    IAM_API_ENDPOINTS.NATIVE_REFRESH,
  ].some((endpoint) => pathname.endsWith(endpoint));
}

function createRequestId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `req_${crypto.randomUUID()}`;
  }

  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
}

function createTraceparent(): string {
  if (typeof crypto === 'undefined' || !crypto.getRandomValues) {
    return `00-${'0'.repeat(32)}-${'0'.repeat(16)}-01`;
  }

  const traceId = crypto.getRandomValues(new Uint8Array(16));
  const spanId = crypto.getRandomValues(new Uint8Array(8));
  const traceIdHex = Array.from(traceId, (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
  const spanIdHex = Array.from(spanId, (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');

  return `00-${traceIdHex}-${spanIdHex}-01`;
}

export function toApiError(
  problem: ErrorResponse | null,
  response: Response
): ApiError {
  if (problem) {
    return {
      status: problem.status,
      code: problem.code,
      message: problem.detail,
      title: problem.title,
      detail: problem.detail,
      instance: problem.instance,
      requestId: problem.request_id,
      traceId: problem.trace_id,
      operationId: problem.operation_id,
      branchTag: problem.branchTag,
      fallback: problem.fallback,
      retryAfter: response.headers.get('Retry-After') ?? undefined,
      errors: problem.errors,
    };
  }

  return {
    status: response.status,
    code: 'HTTP_ERROR',
    message: response.statusText || 'The API request failed.',
    retryAfter: response.headers.get('Retry-After') ?? undefined,
  };
}
