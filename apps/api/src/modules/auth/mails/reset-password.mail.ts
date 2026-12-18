import { Injectable } from '@nestjs/common';
import type { Mailable } from '@nestjs/mail';

import type { Language } from '@roll-bound/contracts';

interface ResetPasswordData {
  /** Better Auth's link: it checks the token, then opens the web reset page. */
  url: string;
  language: Language;
}

const TEXT: Record<Language, { subject: string; open: string; note: string }> =
  {
    en: {
      subject: 'Reset your Rollbound password',
      open: 'Open this link to choose a new password:',
      note: 'The link works for one hour. If you did not ask for this, ignore this email.',
    },
    // cspell:disable
    vi: {
      subject: 'Đặt lại mật khẩu Rollbound',
      open: 'Mở liên kết này để chọn mật khẩu mới:',
      note: 'Liên kết có hiệu lực trong một giờ. Nếu bạn không yêu cầu, hãy bỏ qua email này.',
    },
    // cspell:enable
  };

/** Sent by Better Auth for POST /api/auth/request-password-reset. */
@Injectable()
export class ResetPasswordMail implements Mailable<ResetPasswordData> {
  render({ url, language }: ResetPasswordData) {
    const { subject, open, note } = TEXT[language];
    return { subject, text: [open, url, note].join('\n\n') };
  }
}
