import axios from 'axios';

import {
  type ApiErrorBody as ContractErrorBody,
  ERROR_CODES,
} from '@roll-bound/contracts';

// After this long without an answer, a request counts as lost (spec: Unconfirmed writes).
const LOST_AFTER_MS = 15_000;
const SERVICE_UNAVAILABLE = 503;
const FIRST_SERVER_ERROR = 500;

/** The api answered the request with an error code of its contract: nothing was written. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>
  ) {
    super(message);
  }
}

/** No answer the contract defines: a write may still take effect. */
export class LostResponseError extends Error {}

/** The api refused the write. A stale or missing item, or any other error, needs a read to settle. */
export const isRefusal = (error: unknown): error is ApiError =>
  error instanceof ApiError &&
  error.code !== ERROR_CODES.STALE_VERSION &&
  error.code !== ERROR_CODES.NOT_FOUND;

export const isSessionEnded = (error: unknown) =>
  error instanceof ApiError && error.code === ERROR_CODES.UNAUTHENTICATED;

export const isNotFound = (error: unknown) =>
  error instanceof ApiError && error.code === ERROR_CODES.NOT_FOUND;

const refusalListeners = new Set<() => void>();

/** Calls `listener` when the api refuses an admin request because the account is not an administrator. */
export function onAdminRefused(listener: () => void) {
  refusalListeners.add(listener);
  return () => void refusalListeners.delete(listener);
}

type ApiErrorBody = Partial<Record<keyof ContractErrorBody, unknown>>;

type RequestOptions = {
  method?: string;
  body?: unknown;
  /** Cancels the request, as TanStack Query's queryFn signal does. */
  signal?: AbortSignal;
};

// Same-origin calls through the web app's proxy. A request with no answer after
// LOST_AFTER_MS fails with a timeout, which counts as a lost response.
const http = axios.create({ timeout: LOST_AFTER_MS });

/** Calls the api through the web app's same-origin proxy and returns the JSON body. */
export async function apiRequest<Result>(
  path: string,
  { method = 'GET', body, signal }: RequestOptions = {}
): Promise<Result> {
  try {
    const response = await http.request<Result>({
      url: path,
      method,
      data: body,
      signal,
    });
    return response.data;
  } catch (error) {
    // A cancellation by the caller is not a lost response.
    if (axios.isCancel(error)) throw error;
    const response = axios.isAxiosError(error) ? error.response : undefined;
    if (!response) throw new LostResponseError('No response from the server.');

    // Parsed loosely: a proxy or a crash can answer with any body.
    const data = (
      typeof response.data === 'object' && response.data !== null
        ? response.data
        : {}
    ) as ApiErrorBody;
    // A 503 or a proxy error can come after the write committed.
    if (
      response.status !== SERVICE_UNAVAILABLE &&
      response.status < FIRST_SERVER_ERROR &&
      typeof data.code === 'string'
    ) {
      if (
        path.startsWith('/api/admin/') &&
        data.code === ERROR_CODES.FORBIDDEN
      ) {
        refusalListeners.forEach((listener) => listener());
      }
      throw new ApiError(
        response.status,
        data.code,
        typeof data.message === 'string' ? data.message : 'Request refused.',
        data.fields as ContractErrorBody['fields']
      );
    }
    throw new LostResponseError(`The server answered ${response.status}.`);
  }
}
