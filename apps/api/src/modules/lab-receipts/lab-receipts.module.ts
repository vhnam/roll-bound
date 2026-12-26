import { Module } from '@nestjs/common';

import { LabReceiptsController } from './lab-receipts.controller';
import { LabReceiptsService } from './lab-receipts.service';

@Module({
  controllers: [LabReceiptsController],
  providers: [LabReceiptsService],
})
export class LabReceiptsModule {}
