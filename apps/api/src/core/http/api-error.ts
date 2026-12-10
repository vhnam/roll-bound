import { HttpException, HttpStatus } from '@nestjs/common';

// The error body of the app's API: a stable code for clients, a message for people,
// and for INVALID_INPUT the reason for each field path ("builtInLens.focalMaxMm").
export type ApiErrorBody = {
  code: string;
  message: string;
  fields?: Record<string, string>;
};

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
    'INVALID_INPUT',
    'Check the marked fields.',
    fields
  );
}
