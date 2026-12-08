import type { ErrorCode, FieldError } from '@jobjam/shared';

export type ClientErrorCode = ErrorCode | 'NETWORK_ERROR';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ClientErrorCode,
    readonly fieldErrors: FieldError[] = [],
    readonly requestId?: string,
    options?: ErrorOptions,
  ) {
    super(`API error ${String(status)} ${code}`, options);
    this.name = 'ApiError';
  }
}

export function errorCodeOf(error: unknown): ClientErrorCode {
  return error instanceof ApiError ? error.code : 'INTERNAL_ERROR';
}
