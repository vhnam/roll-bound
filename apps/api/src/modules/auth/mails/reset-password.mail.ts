import { Injectable } from '@nestjs/common';
import type { Mailable } from '@nestjs/mail';

interface ResetPasswordData {
  /** Better Auth's link: it checks the token, then opens the web reset page. */
  url: string;
}

/** Sent by Better Auth for POST /api/auth/request-password-reset. */
@Injectable()
export class ResetPasswordMail implements Mailable<ResetPasswordData> {
  render({ url }: ResetPasswordData) {
    return {
      subject: 'Reset your Rollbound password',
      text: [
        'Open this link to choose a new password:',
        url,
        'The link works for one hour. If you did not ask for this, ignore this email.',
      ].join('\n\n'),
    };
  }
}
