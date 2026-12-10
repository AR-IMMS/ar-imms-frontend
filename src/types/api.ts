export const AUTH_HEADERS = {
  SKIP_AUTH_INJECTION: 'X-Skip-Auth-Injection',
  SKIP_AUTH_REFRESH: 'X-Skip-Auth-Refresh',
} as const;

export interface MetaResponse {
  request_id: string;
  trace_id?: string;
}

export type ApiContractMeta = Partial<MetaResponse>;

export interface CursorPagination {
  type: 'cursor';
  next_cursor: string | null;
}

export interface PagePagination {
  type: 'page';
  page: number;
  page_size: number;
  total_items: number | null;
  total_pages: number | null;
  has_next: boolean;
  has_prev: boolean;
}

export type Pagination = CursorPagination | PagePagination;

export interface SingleResponse<T> {
  data: T;
  meta?: MetaResponse;
}

export interface ListResponse<T> {
  data: T[];
  meta?: MetaResponse;
  pagination?: Pagination;
}

export type ValidationErrorCode =
  | 'INVALID_TYPE'
  | 'INVALID_FORMAT'
  | 'OUT_OF_RANGE'
  | 'UNKNOWN_FIELD'
  | 'INVALID_VALUE';

export interface FieldError {
  field: Array<string | number>;
  code: ValidationErrorCode;
  message: string;
}

export interface ErrorResponse {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  code: string;
  request_id: string;
  trace_id?: string;
  operation_id?: string;
  branchTag?: string;
  fallback?: string;
  errors?: FieldError[];
}

export interface ApiError {
  status: number;
  code: string;
  message: string;
  title?: string;
  detail?: string;
  instance?: string;
  requestId?: string;
  traceId?: string;
  operationId?: string;
  branchTag?: string;
  fallback?: string;
  retryAfter?: string;
  errors?: FieldError[];
}

export type ApiResponse<T> = SingleResponse<T> | ListResponse<T>;

export interface PaginationParams {
  page?: number;
  page_size?: number;
  cursor?: string;
  sort?: string;
}
