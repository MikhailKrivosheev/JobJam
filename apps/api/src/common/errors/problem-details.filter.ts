import { STATUS_CODES } from 'node:http';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { isPrismaKnownError, PrismaErrorCode } from '@jobjam/database';
import { ErrorCode, type ProblemDetails } from '@jobjam/shared';
import type { Request, Response } from 'express';
import { AppException } from './app.exception.js';

type Problem = Omit<ProblemDetails, 'type' | 'title' | 'requestId'>;

const STATUS_TO_CODE: Partial<Record<number, ErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.BadRequest,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.Unauthenticated,
  [HttpStatus.FORBIDDEN]: ErrorCode.Forbidden,
  [HttpStatus.NOT_FOUND]: ErrorCode.NotFound,
  [HttpStatus.CONFLICT]: ErrorCode.Conflict,
  [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.RateLimited,
  [HttpStatus.SERVICE_UNAVAILABLE]: ErrorCode.ServiceUnavailable,
};

/** body-parser errors (malformed JSON, payload too large) are plain errors with an `expose`d 4xx status. */
function isClientHttpError(error: unknown): error is Error & { status: number; expose: true } {
  if (!(error instanceof Error)) return false;
  const { status, expose } = error as Error & { status?: unknown; expose?: unknown };
  return typeof status === 'number' && status >= 400 && status < 500 && expose === true;
}

export function toProblem(error: unknown): Problem {
  if (error instanceof AppException) {
    return {
      status: error.getStatus(),
      code: error.code,
      ...(error.detail ? { detail: error.detail } : {}),
      ...(error.fieldErrors ? { errors: error.fieldErrors } : {}),
    };
  }
  if (error instanceof ThrottlerException) {
    return { status: HttpStatus.TOO_MANY_REQUESTS, code: ErrorCode.RateLimited };
  }
  if (error instanceof HttpException) {
    const status = error.getStatus();
    return {
      status,
      code: STATUS_TO_CODE[status] ?? (status >= 500 ? ErrorCode.Internal : ErrorCode.BadRequest),
    };
  }
  if (isPrismaKnownError(error)) {
    if (error.code === PrismaErrorCode.UniqueConstraint) {
      return { status: HttpStatus.CONFLICT, code: ErrorCode.Conflict };
    }
    if (error.code === PrismaErrorCode.RecordNotFound) {
      return { status: HttpStatus.NOT_FOUND, code: ErrorCode.NotFound };
    }
  }
  if (isClientHttpError(error)) {
    return { status: error.status, code: STATUS_TO_CODE[error.status] ?? ErrorCode.BadRequest };
  }
  return { status: HttpStatus.INTERNAL_SERVER_ERROR, code: ErrorCode.Internal };
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const problem = toProblem(exception);

    if (problem.status >= 500) {
      this.logger.error({ err: exception }, 'Unhandled error');
    }

    const body: ProblemDetails = {
      type: 'about:blank',
      title: STATUS_CODES[problem.status] ?? 'Error',
      ...problem,
      ...(typeof request.id === 'string' ? { requestId: request.id } : {}),
    };
    response.status(problem.status).type('application/problem+json').json(body);
  }
}
