import type { PipeTransform } from '@nestjs/common';
import type { FieldError } from '@jobjam/shared';
import type { z } from 'zod';
import { AppException } from '../errors/app.exception.js';

export function toFieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    path: issue.path.map(String).join('.'),
    code: issue.code,
    message: issue.message,
  }));
}

export class ZodValidationPipe<TSchema extends z.ZodType> implements PipeTransform<
  unknown,
  z.output<TSchema>
> {
  constructor(private readonly schema: TSchema) {}

  transform(value: unknown): z.output<TSchema> {
    const result = this.schema.safeParse(value);
    if (!result.success) throw AppException.validation(toFieldErrors(result.error));
    return result.data;
  }
}
