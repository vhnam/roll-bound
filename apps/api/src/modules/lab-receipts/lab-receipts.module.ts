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
  // The largest receipt (100 rolls and 50 lines, each with all of them and the
  // longest text) is about 530 KB, over the parser's 100 KB default.
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(json({ limit: '1mb' })).forRoutes(LabReceiptsController);
  }
}
