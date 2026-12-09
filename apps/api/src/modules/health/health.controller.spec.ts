import { ServiceUnavailableException } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { Test } from '@nestjs/testing';

import { DatabaseHealthIndicator } from '../../core/database/database.health';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  const isHealthy = vi.fn();
  let appController: HealthController;

  beforeEach(async () => {
    const app = await Test.createTestingModule({
      imports: [TerminusModule],
      controllers: [HealthController],
      providers: [
        { provide: DatabaseHealthIndicator, useValue: { isHealthy } },
      ],
    }).compile();

    appController = app.get(HealthController);
  });

  it('reports the process as up', () => {
    expect(appController.live()).toEqual({ status: 'ok' });
  });

  it('is ready when the database answers', async () => {
    isHealthy.mockResolvedValue({ database: { status: 'up' } });
    await expect(appController.ready()).resolves.toMatchObject({
      status: 'ok',
    });
  });

  it('is not ready when the database is down', async () => {
    isHealthy.mockResolvedValue({ database: { status: 'down' } });
    await expect(appController.ready()).rejects.toBeInstanceOf(
      ServiceUnavailableException
    );
  });
});
