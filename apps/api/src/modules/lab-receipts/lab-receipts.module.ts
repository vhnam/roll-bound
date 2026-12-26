import { Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { json } from 'express';

import { LabReceiptsController } from './lab-receipts.controller';
import { LabReceiptsService } from './lab-receipts.service';

// Global only so that its middleware runs before the auth module's body parser.
@Global()
@Module({
  controllers: [LabReceiptsController],
  providers: [LabReceiptsService],
})
export class LabReceiptsModule implements NestModule {
  // The largest receipt (100 rolls on it and on each of 50 lines) is about
  // 200 KB, over the parser's 100 KB default.
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(json({ limit: '256kb' })).forRoutes(LabReceiptsController);
  }
}
