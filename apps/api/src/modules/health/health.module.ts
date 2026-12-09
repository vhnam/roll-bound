import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';

import { DatabaseHealthIndicator } from '../../core/database/database.health';
import { HealthController } from './health.controller';

@Module({
  // On SIGTERM, /ready answers 503 for this long before Nest closes, so traffic drains first.
  imports: [TerminusModule.forRoot({ gracefulShutdownTimeoutMs: 2000 })],
  controllers: [HealthController],
  providers: [DatabaseHealthIndicator],
})
export class HealthModule {}
