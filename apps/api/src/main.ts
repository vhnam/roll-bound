import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { env } from './core/config/env.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(env.PORT);
}
await bootstrap();
