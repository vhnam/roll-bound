import { HttpException, HttpStatus } from '@nestjs/common';

import { type ApiErrorBody, ERROR_CODES } from '@roll-bound/contracts';

export class ApiError extends HttpException {
  constructor(
    status: HttpStatus,
    code: string,
    message: string,
    fields?: Record<string, string>
  ) {
    super(
      { code, message, ...(fields && { fields }) } satisfies ApiErrorBody,
      status
    );
  }
}

export function invalidInput(fields: Record<string, string>) {
  return new ApiError(
    HttpStatus.BAD_REQUEST,
    ERROR_CODES.INVALID_INPUT,
    'Check the marked fields.',
    fields
  );
}
