import { Module } from '@nestjs/common';

import { CamerasController } from './cameras/cameras.controller';
import { CamerasRepository } from './cameras/cameras.repository';
import { CamerasService } from './cameras/cameras.service';
import { LensesController } from './lenses/lenses.controller';
import { LensesRepository } from './lenses/lenses.repository';
import { LensesService } from './lenses/lenses.service';
import { AdminMountsController } from './mounts/admin-mounts.controller';
import { MountsController } from './mounts/mounts.controller';
import { MountsRepository } from './mounts/mounts.repository';
import { MountsService } from './mounts/mounts.service';

@Module({
  controllers: [
    MountsController,
    AdminMountsController,
    CamerasController,
    LensesController,
  ],
  providers: [
    MountsRepository,
    MountsService,
    CamerasRepository,
    CamerasService,
    LensesRepository,
    LensesService,
  ],
})
export class GearModule {}
