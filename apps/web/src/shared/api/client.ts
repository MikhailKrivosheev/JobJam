import { problemDetailsSchema } from '@jobjam/shared';
import type { z } from 'zod';
import { ApiError } from './api-error';

const API_BASE = '/api/v1';

interface RequestOptions<TSchema extends z.ZodType | undefined> {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  schema?: TSchema;
}

type Result<TSchema> = TSchema extends z.ZodType ? z.output<TSchema> : undefined;

export async function apiRequest<TSchema extends z.ZodType | undefined = undefined>(
  path: string,
  { method = 'GET', body, schema }: RequestOptions<TSchema> = {},
): Promise<Result<TSchema>> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new ApiError(0, 'NETWORK_ERROR', [], undefined, { cause: error });
  }

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const problem = problemDetailsSchema.safeParse(payload);
    if (problem.success) {
      throw new ApiError(
        response.status,
        problem.data.code,
        problem.data.errors,
        problem.data.requestId,
      );
    }
    // Non-API error (e.g. the proxy cannot reach the API).
    throw new ApiError(
      response.status,
      response.status >= 500 ? 'SERVICE_UNAVAILABLE' : 'BAD_REQUEST',
    );
  }

  if (!schema) return undefined as Result<TSchema>;
  return schema.parse(await response.json()) as Result<TSchema>;
}
