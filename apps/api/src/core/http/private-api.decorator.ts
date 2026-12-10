import {
  applyDecorators,
  CallHandler,
  ExecutionContext,
  NestInterceptor,
  StandardSchemaValidationPipe,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import type { Response } from 'express';

import { invalidInput } from './api-error';
import { ApiErrorFilter } from './api-error.filter';
import { TrustedOriginGuard } from './trusted-origin.guard';

// Validates parameters that declare a schema; a failure is INVALID_INPUT with the
// reason for each field path.
const validationPipe = new StandardSchemaValidationPipe({
  exceptionFactory: (issues) => {
    const fields: Record<string, string> = {};
    for (const issue of issues) {
      const path = (issue.path ?? [])
        .map((segment) => (typeof segment === 'object' ? segment.key : segment))
        .join('.');
      fields[path] ??= issue.message;
    }
    return invalidInput(fields);
  },
});

const noStore: NestInterceptor = {
  intercept(context: ExecutionContext, next: CallHandler) {
    context
      .switchToHttp()
      .getResponse<Response>()
      .setHeader('Cache-Control', 'no-store');
    return next.handle();
  },
};

// For a controller that serves a signed-in user's data: the spec's error body,
// validation, the origin check on writes, and no caching. Scoped to such controllers
// so that /ready keeps terminus's body and Better Auth keeps its own.
export function PrivateApi(unavailableCode: string) {
  return applyDecorators(
    UseFilters(new ApiErrorFilter(unavailableCode)),
    UseGuards(TrustedOriginGuard),
    UsePipes(validationPipe),
    UseInterceptors(noStore)
  );
}
