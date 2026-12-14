import { Module } from '@nestjs/common';

import { FilmRollsController } from './film-rolls.controller';
import { FilmRollsService } from './film-rolls.service';

@Module({ controllers: [FilmRollsController], providers: [FilmRollsService] })
export class FilmRollsModule {}
