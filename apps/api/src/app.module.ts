import { Module } from '@nestjs/common';

import { DatabaseModule } from '#/core/database/database.module';
import { MailModule } from '#/core/mail/mail.module';
import { AccountModule } from '#/modules/account/account.module';
import { AuthModule } from '#/modules/auth/auth.module';
import { FilmRollsModule } from '#/modules/film-rolls/film-rolls.module';
import { FilmStocksModule } from '#/modules/film-stocks/film-stocks.module';
import { GearModule } from '#/modules/gear/gear.module';
import { HealthModule } from '#/modules/health/health.module';
import { LabReceiptsModule } from '#/modules/lab-receipts/lab-receipts.module';
import { LabsModule } from '#/modules/labs/labs.module';
import { ScannersModule } from '#/modules/scanners/scanners.module';

@Module({
  imports: [
    DatabaseModule,
    MailModule,
    // Before AuthModule: its body limit must win over the global parser.
    LabReceiptsModule,
    AuthModule,
    AccountModule,
    HealthModule,
    GearModule,
    FilmStocksModule,
    FilmRollsModule,
    LabsModule,
    ScannersModule,
  ],
})
export class AppModule {}
