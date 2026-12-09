import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { env } from './core/config/env';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
  });
  app.enableShutdownHooks();
  await app.listen(env.PORT);
}
await bootstrap();
