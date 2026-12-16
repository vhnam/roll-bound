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

// `noun` names the item in the message, in lower case: "film stock".
export const notFound = (noun: string) =>
  new ApiError(
    HttpStatus.NOT_FOUND,
    ERROR_CODES.NOT_FOUND,
    `This ${noun} was not found.`
  );

export const staleVersion = (noun: string) =>
  new ApiError(
    HttpStatus.CONFLICT,
    ERROR_CODES.STALE_VERSION,
    `This ${noun} was changed since you opened it.`
  );

export const idInUse = (noun: string) =>
  new ApiError(
    HttpStatus.CONFLICT,
    ERROR_CODES.ID_IN_USE,
    `A ${noun} with this ID already exists.`
  );
