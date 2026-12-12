import type {
  ApiError,
  ErrorResponse,
  ListResponse,
  SingleResponse,
} from '@/types/api';
import { kyClient, toApiError } from './ky-client';
import { HTTPError, Options } from 'ky';
import parseProblemResponse, {
  isApiError,
  isRecord,
} from '../utils/parseProblemResponse';

export interface ExtendedHttpOptions extends Options {
  includeAuth?: boolean;
  skipAuthHooks?: boolean;
  timeout?: number;
  idempotencyKey?: string;
  service?:
    'identity' | 'asset' | 'monitoring' | 'ticket' | 'incident' | 'fleet';
}

export type HttpResponse<T> = SingleResponse<T> | ListResponse<T>;

export interface HttpResponseWithHeaders<T> {
  response: HttpResponse<T> | null;
  headers: Headers;
}

const SERVICE_URLS: Record<
  NonNullable<ExtendedHttpOptions['service']>,
  string
> = {
  identity:
    process.env.NEXT_PUBLIC_IDENTITY_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    '',
  asset:
    process.env.NEXT_PUBLIC_ASSET_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    '',
  monitoring:
    process.env.NEXT_PUBLIC_MONITORING_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    '',
  ticket:
    process.env.NEXT_PUBLIC_TICKET_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    '',
  incident:
    process.env.NEXT_PUBLIC_INCIDENT_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    '',
  fleet:
    process.env.NEXT_PUBLIC_FLEET_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    '',
};

// export async function http<T>(
//   url: string,
//   options: ExtendedHttpOptions = {}
// ): Promise<T> {
//   const envelope = await httpResponse<T | T[]>(url, options);

//   if (envelope === null) {
//     return null as T;
//   }

//   return envelope.data as T;
// }

export async function httpResponse<T>(
  url: string,
  options: ExtendedHttpOptions = {}
): Promise<HttpResponse<T> | null> {
  const { response } = await httpResponseWithHeaders<T>(url, options);
  return response;
}

export async function httpResponseWithHeaders<T>(
  url: string,
  options: ExtendedHttpOptions = {}
): Promise<HttpResponseWithHeaders<T>> {
  const response = await requestRawResponse(url, options);

  if (response.status === 204) {
    return { response: null, headers: response.headers };
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw createInvalidEnvelopeError(
      response,
      'The API returned an invalid JSON success response.'
    );
  }

  if (!isRecord(json) || !('data' in json)) {
    throw createInvalidEnvelopeError(response);
  }

  return {
    response: json as unknown as HttpResponse<T>,
    headers: response.headers,
  };
}

export async function httpBlob(
  url: string,
  options: ExtendedHttpOptions = {}
): Promise<Blob> {
  const response = await requestRawResponse(url, options);
  return response.blob();
}

export async function requestRawResponse(
  url: string,
  options: ExtendedHttpOptions
): Promise<Response> {
  try {
    return await kyClient(url, prepareHttpOptions(url, options));
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw error;
    }

    if (error instanceof HTTPError) {
      const problem = await readProblemResponse(error.response);
      throw toApiError(problem, error.response);
    }

    if (error instanceof Error && error.name === 'TimeoutError') {
      throw {
        status: 0,
        code: 'REQUEST_TIMEOUT',
        message: 'Server is not responding. Please try again later.',
      } satisfies ApiError;
    }

    throw {
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Network error. Please check your connection.',
    } satisfies ApiError;
  }
}

export async function httpList<T>(
  url: string,
  options: ExtendedHttpOptions = {}
): Promise<ListResponse<T>> {
  const response = await httpResponse<T>(url, options);
  if (!response) {
    throw {
      status: 204,
      code: 'NO_CONTENT',
      message: 'The list returned no content.',
    } satisfies ApiError;
  }

  if (!Array.isArray(response.data)) {
    throw {
      status: 200,
      code: 'INVALID_RESPONSE',
      message: 'The list returned an invalid response format.',
    } satisfies ApiError;
  }

  return response as ListResponse<T>;
}

function shouldUseLocalApiProxy(url: string, servicePrefix?: string): boolean {
  if (
    typeof window === 'undefined' ||
    process.env.NODE_ENV !== 'development' ||
    !url.startsWith('/api/v1/')
  ) {
    return false;
  }

  const publicApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!publicApiUrl) {
    return false;
  }

  return !servicePrefix || servicePrefix === publicApiUrl;
}

function prepareHttpOptions(
  url: string,
  options: ExtendedHttpOptions
): ExtendedHttpOptions {
  const headers = new Headers(options.headers as HeadersInit);

  if (options.idempotencyKey) {
    headers.set('Idempotency-Key', options.idempotencyKey);
  }

  if (options.includeAuth === false) {
    headers.set('X-Skip-Auth-Injection', 'true');
  }

  if (options.skipAuthHooks) {
    headers.set('X-Skip-Auth-Injection', 'true');
    headers.set('X-Skip-Auth-Refresh', 'true');
  }

  const servicePrefix = options.service
    ? SERVICE_URLS[options.service]
    : undefined;

  if (shouldUseLocalApiProxy(url, servicePrefix)) {
    return {
      ...options,
      headers,
      prefix: '',
    };
  }

  return {
    ...options,
    headers,
    ...(options.prefix !== undefined
      ? { prefix: options.prefix }
      : servicePrefix
        ? { prefix: servicePrefix }
        : {}),
  };
}

function createInvalidEnvelopeError(
  response: Response,
  message = 'The API returned an invalid success response envelope.'
): ApiError {
  return {
    status: response.status,
    code: 'INVALID_RESPONSE',
    message,
  };
}

async function readProblemResponse(
  response: Response
): Promise<ErrorResponse | null> {
  const contentType = response.headers.get('content-type');
  if (
    !contentType?.includes('application/problem+json') &&
    !contentType?.includes('application/json')
  ) {
    return null;
  }

  try {
    return parseProblemResponse(await response.clone().json(), response.status);
  } catch {
    return null;
  }
}
