import type { IncomingHttpHeaders } from 'node:http';

import { HttpStatus, Injectable } from '@nestjs/common';
import { AuthService } from '@thallesp/nestjs-better-auth';
import { APIError } from 'better-auth/api';
import { fromNodeHeaders } from 'better-auth/node';

import { ERROR_CODES, type Language } from '@roll-bound/contracts';

import { ApiError } from '#/core/http/api-error';
import type { createAuth } from '#/modules/auth/auth.factory';

@Injectable()
export class AccountService {
  constructor(
    private readonly auth: AuthService<ReturnType<typeof createAuth>>
  ) {}

  /** Refused when the account has a password. Signs out every other session. */
  async createPassword(newPassword: string, incoming: IncomingHttpHeaders) {
    const headers = fromNodeHeaders(incoming);
    try {
      await this.auth.api.setPassword({ body: { newPassword }, headers });
    } catch (error) {
      if (
        error instanceof APIError &&
        error.body?.code === 'PASSWORD_ALREADY_SET'
      ) {
        throw new ApiError(
          HttpStatus.CONFLICT,
          ERROR_CODES.PASSWORD_ALREADY_SET,
          'This account already has a password.'
        );
      }
      throw error;
    }
    await this.auth.api.revokeOtherSessions({ headers });
  }

  async setLanguage(userId: string, language: Language) {
    const { internalAdapter } = await this.auth.instance.$context;
    await internalAdapter.updateUser(userId, { language });
  }

  /** Keeps all data and signs out everywhere. The next sign-in restores the account. */
  async archive(userId: string) {
    const { internalAdapter } = await this.auth.instance.$context;
    await internalAdapter.updateUser(userId, { archivedAt: new Date() });
    await internalAdapter.deleteUserSessions(userId);
  }
}
