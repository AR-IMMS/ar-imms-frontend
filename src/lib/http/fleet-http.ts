import { httpDeleteNoContent, httpPostNoContent } from './http-methods';
import { requestRawResponse, type ExtendedHttpOptions } from './http-wrapper';
import { isRecord } from '../utils/parseProblemResponse';
import { createFleetIdempotencyKey } from '@/features/web-dashboard/fleet-management/lib/fleet-utils';
import type { ApiContractMeta, ApiError, CursorPagination } from '@/types/api';
import type {
  FleetCursorListResponse,
  FleetSingleResponse,
  FleetSingleResponseWithHeaders,
} from '@/types/fleet-inventory';

export interface FleetHttpOptions extends Omit<ExtendedHttpOptions, 'service'> {
  requireIdempotencyKey?: boolean;
}

const TRACE_ID_PATTERN = /^[0-9a-f]{32}$/;

function withFleetOptions(options?: FleetHttpOptions): ExtendedHttpOptions {
  const { requireIdempotencyKey, idempotencyKey, ...rest } = options ?? {};
  const resolvedIdempotencyKey =
    idempotencyKey ??
    (requireIdempotencyKey ? createFleetIdempotencyKey() : undefined);

  return {
    ...rest,
    service: 'fleet',
    ...(resolvedIdempotencyKey
      ? { idempotencyKey: resolvedIdempotencyKey }
      : {}),
  };
}

function createInvalidResponseError(
  status = 502,
  message = 'The Fleet API response does not match its contract.'
): ApiError {
  return {
    status,
    code: 'INVALID_RESPONSE',
    message,
  };
}

function isContractMeta(value: unknown): value is ApiContractMeta {
  if (!isRecord(value)) {
    return false;
  }

  const hasValidRequestId =
    value.request_id === undefined ||
    (typeof value.request_id === 'string' && value.request_id.length > 0);
  const hasValidTraceId =
    value.trace_id === undefined ||
    (typeof value.trace_id === 'string' &&
      TRACE_ID_PATTERN.test(value.trace_id));

  return hasValidRequestId && hasValidTraceId;
}

function isCursorPagination(value: unknown): value is CursorPagination {
  return (
    isRecord(value) &&
    value.type === 'cursor' &&
    (typeof value.next_cursor === 'string' || value.next_cursor === null)
  );
}

async function parseJsonPayload(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw createInvalidResponseError(
      response.status,
      'The Fleet API returned an invalid JSON success response.'
    );
  }
}

export async function fleetRequestSingleWithHeaders<T>(
  url: string,
  options?: FleetHttpOptions
): Promise<FleetSingleResponseWithHeaders<T>> {
  const response = await requestRawResponse(url, withFleetOptions(options));
  const json = await parseJsonPayload(response);

  if (!isRecord(json)) {
    throw createInvalidResponseError(response.status);
  }

  if ('data' in json && !Array.isArray(json.data)) {
    return {
      data: json.data as T,
      ...(isContractMeta(json.meta) ? { meta: json.meta } : {}),
      headers: response.headers,
    };
  }

  return {
    data: json as T,
    headers: response.headers,
  };
}

export async function fleetRequestSingle<T>(
  url: string,
  options?: FleetHttpOptions
): Promise<FleetSingleResponse<T>> {
  const { data, meta } = await fleetRequestSingleWithHeaders<T>(url, options);
  return {
    data,
    ...(meta ? { meta } : {}),
  };
}

export async function fleetGetCursorList<T>(
  url: string,
  options?: FleetHttpOptions
): Promise<FleetCursorListResponse<T>> {
  const response = await requestRawResponse(
    url,
    withFleetOptions({ ...options, method: 'GET' })
  );
  const json = await parseJsonPayload(response);

  if (
    !isRecord(json) ||
    !Array.isArray(json.data) ||
    !isCursorPagination(json.pagination)
  ) {
    throw createInvalidResponseError(response.status);
  }

  return {
    data: json.data as T[],
    ...(isContractMeta(json.meta) ? { meta: json.meta } : {}),
    pagination: json.pagination,
  };
}

export function fleetDeleteNoContent(
  url: string,
  options?: FleetHttpOptions
): Promise<void> {
  return httpDeleteNoContent(url, withFleetOptions(options));
}

export function fleetPostNoContent(
  url: string,
  options?: FleetHttpOptions
): Promise<void> {
  return httpPostNoContent(url, withFleetOptions(options));
}

export async function fleetRequestText(
  url: string,
  options?: FleetHttpOptions
): Promise<string> {
  const response = await requestRawResponse(
    url,
    withFleetOptions({ ...options, method: 'GET' })
  );
  return response.text();
}
