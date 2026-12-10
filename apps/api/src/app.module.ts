import { Module } from '@nestjs/common';
import { MailModule, SmtpTransport } from '@nestjs/mail';

import { env } from '@/core/config/env';
import { DatabaseModule } from '@/core/database/database.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { HealthModule } from '@/modules/health/health.module';

@Module({
  imports: [
    DatabaseModule,
    // Global. Locally SMTP_URL points at Mailpit from compose.yaml (inbox at http://localhost:8025).
    MailModule.forRoot({
      transport: new SmtpTransport({ url: env.SMTP_URL }),
      from: env.MAIL_FROM,
    }),
    AuthModule,
    HealthModule,
  ],
})
export class AppModule {}
