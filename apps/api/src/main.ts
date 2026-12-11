import { NestFactory } from '@nestjs/core';

import { env } from '#/core/config/env';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
  });
  app.enableShutdownHooks();
  await app.listen(env.PORT);
}
await bootstrap();
