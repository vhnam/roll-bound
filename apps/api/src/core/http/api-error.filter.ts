import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { DrizzleQueryError } from 'drizzle-orm';
import type { Response } from 'express';

import { type ApiErrorBody, ERROR_CODES } from '@roll-bound/contracts';

const CODES: Partial<Record<HttpStatus, string>> = {
  [HttpStatus.BAD_REQUEST]: ERROR_CODES.INVALID_INPUT,
  [HttpStatus.UNAUTHORIZED]: ERROR_CODES.UNAUTHENTICATED,
  [HttpStatus.FORBIDDEN]: ERROR_CODES.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ERROR_CODES.NOT_FOUND,
};

// A failed query, or a connection error from the pool (ECONNREFUSED, pg codes).
function isStorageFailure(error: unknown) {
  return (
    error instanceof DrizzleQueryError ||
    (error instanceof Error &&
      typeof (error as { code?: unknown }).code === 'string')
  );
}

// Answers every error in ApiErrorBody form. A storage failure is a 503 with the
// given code, which tells the client that the write may still have happened.
@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiErrorFilter.name);

  constructor(private readonly unavailableCode: string) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    response.setHeader('Cache-Control', 'no-store');

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'object' && 'code' in body) {
        response.status(status).json(body);
        return;
      }
      response.status(status).json({
        code: CODES[status as HttpStatus] ?? HttpStatus[status] ?? 'ERROR',
        message: exception.message,
      } satisfies ApiErrorBody);
      return;
    }

    this.logger.error(exception);
    if (isStorageFailure(exception)) {
      response.status(HttpStatus.SERVICE_UNAVAILABLE).json({
        code: this.unavailableCode,
        message: 'The service is unavailable. Try again.',
      } satisfies ApiErrorBody);
      return;
    }
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: 'Something went wrong.',
    } satisfies ApiErrorBody);
  }
}
