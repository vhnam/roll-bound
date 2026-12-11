import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

import { ERROR_CODES } from '@roll-bound/contracts';

import { env } from '#/core/config/env';

import { ApiError } from './api-error';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Cookie-authenticated writes must come from a trusted web origin, as Better Auth
// requires for its own routes. The web app's proxy forwards the browser's Origin.
@Injectable()
export class TrustedOriginGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(request.method)) {
      return true;
    }
    const origin = request.headers.origin;
    if (origin && env.BETTER_AUTH_TRUSTED_ORIGINS.includes(origin)) {
      return true;
    }
    throw new ApiError(
      HttpStatus.FORBIDDEN,
      ERROR_CODES.ORIGIN_DENIED,
      'This request did not come from a trusted origin.'
    );
  }
}
