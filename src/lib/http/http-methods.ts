import {
  httpBlob,
  httpList,
  httpResponse,
  httpResponseWithHeaders,
  type ExtendedHttpOptions,
  type HttpResponse,
} from './http-wrapper';
import type {
  ApiError,
  CursorPagination,
  ListResponse,
  MetaResponse,
  SingleResponse,
} from '@/types/api';

export const httpGetSingle = <T>(
  url: string,
  options?: ExtendedHttpOptions
): Promise<SingleResponse<T> & { meta: MetaResponse }> =>
  requestSingle<T>(url, { ...options, method: 'GET' });

export const httpGetResponse = <T>(
  url: string,
  options?: ExtendedHttpOptions
): Promise<HttpResponse<T> | null> =>
  httpResponse<T>(url, { ...options, method: 'GET' });

export const httpGetList = <T>(
  url: string,
  options?: ExtendedHttpOptions
): Promise<ListResponse<T>> => httpList<T>(url, { ...options, method: 'GET' });

export async function httpRequestSingleWithHeaders<T>(
  url: string,
  options: ExtendedHttpOptions
): Promise<SingleResponse<T> & { headers: Headers }> {
  const { response, headers } = await httpResponseWithHeaders<T>(url, options);
  if (!response || isListResponse(response)) {
    throw invalidResponse();
  }

  return {
    data: response.data,
    ...(response.meta ? { meta: response.meta } : {}),
    headers,
  };
}

export async function httpRequestSingle<T>(
  url: string,
  options: ExtendedHttpOptions
): Promise<SingleResponse<T>> {
  const response = await httpResponse<T>(url, options);
  if (!response || isListResponse(response)) {
    throw invalidResponse();
  }

  return {
    data: response.data,
    ...(response.meta ? { meta: response.meta } : {}),
  };
}

export async function httpGetCursorList<T>(
  url: string,
  options?: ExtendedHttpOptions
): Promise<
  ListResponse<T> & { meta: MetaResponse; pagination: CursorPagination }
> {
  const response = await httpGetList<T>(url, options);
  if (
    !isMetaResponse(response.meta) ||
    !isCursorPagination(response.pagination)
  ) {
    throw invalidResponse();
  }

  return {
    data: response.data,
    meta: response.meta,
    pagination: response.pagination,
  };
}

export async function httpGetCursorListOptionalMeta<T>(
  url: string,
  options?: ExtendedHttpOptions
): Promise<ListResponse<T> & { pagination: CursorPagination }> {
  const response = await httpGetList<T>(url, options);
  if (!isCursorPagination(response.pagination)) {
    throw invalidResponse();
  }

  return {
    data: response.data,
    ...(response.meta ? { meta: response.meta } : {}),
    pagination: response.pagination,
  };
}

export const httpPostSingle = <T>(
  url: string,
  body?: unknown,
  options?: ExtendedHttpOptions
): Promise<SingleResponse<T> & { meta: MetaResponse }> =>
  requestSingle<T>(url, {
    ...options,
    method: 'POST',
    ...getBodyOptions(body),
  });

export const httpPostNoContent = (
  url: string,
  options?: ExtendedHttpOptions
): Promise<void> => requestNoContent(url, { ...options, method: 'POST' });

export const httpDeleteNoContent = (
  url: string,
  options?: ExtendedHttpOptions
): Promise<void> => requestNoContent(url, { ...options, method: 'DELETE' });

export const httpPostBlob = (
  url: string,
  body: unknown,
  options?: ExtendedHttpOptions
): Promise<Blob> =>
  httpBlob(url, {
    ...options,
    method: 'POST',
    ...getBodyOptions(body),
  });

export const httpPutSingle = <T>(
  url: string,
  body: unknown,
  options?: ExtendedHttpOptions
): Promise<SingleResponse<T> & { meta: MetaResponse }> =>
  requestSingle<T>(url, {
    ...options,
    method: 'PUT',
    ...getBodyOptions(body),
  });

export const httpPatchSingle = <T>(
  url: string,
  body: unknown,
  options?: ExtendedHttpOptions
): Promise<SingleResponse<T> & { meta: MetaResponse }> =>
  requestSingle<T>(url, {
    ...options,
    method: 'PATCH',
    ...getBodyOptions(body),
  });

export const httpDeleteSingle = <T>(
  url: string,
  options?: ExtendedHttpOptions
): Promise<SingleResponse<T> & { meta: MetaResponse }> =>
  requestSingle<T>(url, { ...options, method: 'DELETE' });

function isCursorPagination(value: unknown): value is CursorPagination {
  return (
    isRecord(value) &&
    value.type === 'cursor' &&
    (typeof value.next_cursor === 'string' || value.next_cursor === null)
  );
}

function invalidResponse(
  message = 'The API response does not match its contract.'
): ApiError {
  return {
    status: 502,
    code: 'INVALID_RESPONSE',
    message,
  };
}

function isMetaResponse(value: unknown): value is MetaResponse {
  return (
    isRecord(value) &&
    typeof value.request_id === 'string' &&
    value.request_id.length > 0 &&
    (value.trace_id === undefined ||
      (typeof value.trace_id === 'string' &&
        /^[0-9a-f]{32}$/.test(value.trace_id)))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isListResponse<T>(
  response: HttpResponse<T>
): response is ListResponse<T> {
  return 'pagination' in response;
}

async function requestSingle<T>(
  url: string,
  options: ExtendedHttpOptions
): Promise<SingleResponse<T> & { meta: MetaResponse }> {
  const response = await httpResponse<T>(url, options);
  if (!response || isListResponse(response) || !isMetaResponse(response.meta)) {
    throw invalidResponse();
  }

  return {
    data: response.data,
    meta: response.meta,
  };
}

async function requestNoContent(
  url: string,
  options: ExtendedHttpOptions
): Promise<void> {
  const response = await httpResponse<never>(url, options);
  if (response !== null) {
    throw invalidResponse();
  }
}

function getBodyOptions(
  body: unknown
): Pick<ExtendedHttpOptions, 'body' | 'json'> {
  if (body === undefined) {
    return {};
  }

  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    return { body };
  }

  return { json: body };
}

// export const httpPatch = <T>(
//   url: string,
//   body?: unknown,
//   options?: ExtendedHttpOptions
// ) => {
//   const isFormData = body instanceof FormData;
//   return http<T>(url, {
//     ...options,
//     method: 'PATCH',
//     ...(isFormData ? { body } : { json: body }),
//   });
// };

// export const httpPut = <T>(
//   url: string,
//   body?: unknown,
//   options?: ExtendedHttpOptions
// ) => {
//   const isFormData = body instanceof FormData;
//   return http<T>(url, {
//     ...options,
//     method: 'PUT',
//     ...(isFormData ? { body } : { json: body }),
//   });
// };

// export const httpGet = <T>(url: string, options?: ExtendedHttpOptions) =>
//   http<T>(url, { ...options, method: 'GET' });

// export const httpPost = <T>(
//   url: string,
//   body?: unknown,
//   options?: ExtendedHttpOptions
// ) => {
//   const isFormData = body instanceof FormData;
//   return http<T>(url, {
//     ...options,
//     method: 'POST',
//     ...(isFormData ? { body } : { json: body }), // Ky tự động hóa header dựa trên kiểu data
//   });
// };

// export const httpDelete = <T>(url: string, options?: ExtendedHttpOptions) =>
//   http<T>(url, { ...options, method: 'DELETE' });
