import { Module } from '@nestjs/common';
import { MailModule as NestMailModule, SmtpTransport } from '@nestjs/mail';

import { env } from '@/core/config/env';

/** Sends the app's email. Each feature keeps its mail classes in its own `mails/` folder and injects `Mailer` to send them. */
@Module({
  imports: [
    // Global, so `Mailer` is injectable everywhere.
    // Locally SMTP_URL points at Mailpit from compose.yaml (inbox at http://localhost:8025).
    NestMailModule.forRoot({
      transport: new SmtpTransport({ url: env.SMTP_URL }),
      from: env.MAIL_FROM,
    }),
  ],
})
export class MailModule {}
