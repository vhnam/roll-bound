import { Module } from '@nestjs/common';

import { AdminScannersController } from './admin-scanners.controller';
import { ScannersController } from './scanners.controller';
import { ScannersRepository } from './scanners.repository';
import { ScannersService } from './scanners.service';

@Module({
  controllers: [ScannersController, AdminScannersController],
  providers: [ScannersRepository, ScannersService],
})
export class ScannersModule {}
