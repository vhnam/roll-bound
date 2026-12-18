import { Module } from '@nestjs/common';

import { CamerasRepository } from '#/modules/gear/cameras/cameras.repository';
import { LensesRepository } from '#/modules/gear/lenses/lenses.repository';

import {
  FilmRollsController,
  CameraSessionsController,
} from './film-rolls.controller';
import { FilmRollsService } from './film-rolls.service';

@Module({
  controllers: [FilmRollsController, CameraSessionsController],
  providers: [FilmRollsService, CamerasRepository, LensesRepository],
})
export class FilmRollsModule {}
