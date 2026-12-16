import { Module } from '@nestjs/common';

import { AdminLabsController } from './admin-labs.controller';
import { LabsController } from './labs.controller';
import { LabsRepository } from './labs.repository';
import { LabsService } from './labs.service';

@Module({
  controllers: [LabsController, AdminLabsController],
  providers: [LabsRepository, LabsService],
})
export class LabsModule {}
