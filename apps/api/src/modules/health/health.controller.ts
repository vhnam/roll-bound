import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';

import { DatabaseHealthIndicator } from '../../core/database/database.health';

@Controller()
@AllowAnonymous()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: DatabaseHealthIndicator
  ) {}

  // Liveness: answers while the process is up, without touching the database.
  @Get('health')
  live() {
    return { status: 'ok' };
  }

  // Readiness: 503 when Postgres does not answer.
  @Get('ready')
  @HealthCheck()
  ready() {
    return this.health.check([() => this.database.isHealthy('database')]);
  }
}
