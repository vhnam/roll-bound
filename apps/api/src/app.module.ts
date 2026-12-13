import { Module } from '@nestjs/common';

import { DatabaseModule } from '#/core/database/database.module';
import { MailModule } from '#/core/mail/mail.module';
import { AccountModule } from '#/modules/account/account.module';
import { AuthModule } from '#/modules/auth/auth.module';
import { FilmStocksModule } from '#/modules/film-stocks/film-stocks.module';
import { GearModule } from '#/modules/gear/gear.module';
import { HealthModule } from '#/modules/health/health.module';

@Module({
  imports: [
    DatabaseModule,
    MailModule,
    AuthModule,
    AccountModule,
    HealthModule,
    GearModule,
    FilmStocksModule,
  ],
})
export class AppModule {}
