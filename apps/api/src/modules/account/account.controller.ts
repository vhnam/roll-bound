import { Body, Controller, HttpCode, Post, Put, Req } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { Request } from 'express';

import {
  type CreatePassword,
  createPasswordSchema,
  ERROR_CODES,
} from '@roll-bound/contracts';

import { PrivateApi } from '#/core/http/private-api.decorator';

import { AccountService } from './account.service';

// Acts only on the session's own account: no route takes a user ID.
@Controller('api/account')
@PrivateApi(ERROR_CODES.ACCOUNT_UNAVAILABLE)
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Put('password')
  @HttpCode(204)
  createPassword(
    @Body({ schema: createPasswordSchema }) body: CreatePassword,
    @Req() request: Request
  ) {
    return this.account.createPassword(body.newPassword, request.headers);
  }

  @Post('archive')
  @HttpCode(204)
  archive(@Session() session: UserSession) {
    return this.account.archive(session.user.id);
  }
}
