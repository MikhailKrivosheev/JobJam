import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode, type FieldError } from '@jobjam/shared';

export class AppException extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: ErrorCode,
    readonly detail?: string,
    readonly fieldErrors?: FieldError[],
  ) {
    super(detail ?? code, status);
  }

  static validation(errors: FieldError[]): AppException {
    return new AppException(
      HttpStatus.BAD_REQUEST,
      ErrorCode.ValidationFailed,
      'Request validation failed',
      errors,
    );
  }

  static unauthenticated(): AppException {
    return new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.Unauthenticated);
  }

  static notFound(detail?: string): AppException {
    return new AppException(HttpStatus.NOT_FOUND, ErrorCode.NotFound, detail);
  }
}
