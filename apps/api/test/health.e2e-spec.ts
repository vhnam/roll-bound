import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../src/app.module';

describe('Health (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/health (GET) answers without a session', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  // Each test builds a new app; this fails if the pool from a closed app is reused.
  it('/ready (GET) reaches Postgres', () => {
    return request(app.getHttpServer())
      .get('/ready')
      .expect(200)
      .expect((res) => expect(res.body.info.database.status).toBe('up'));
  });

  afterEach(async () => {
    await app.close();
  });
});
