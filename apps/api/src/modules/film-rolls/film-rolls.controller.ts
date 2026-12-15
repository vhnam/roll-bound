import {
  Body,
  HttpCode,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { z } from 'zod';

import {
  ERROR_CODES,
  filmRollActionSchema,
  type FilmRollAction,
  createFilmRollsSchema,
  updateFilmRollSchema,
  type CreateFilmRolls,
  type UpdateFilmRoll,
} from '@roll-bound/contracts';

import { PrivateApi } from '#/core/http/private-api.decorator';

import { FilmRollsService } from './film-rolls.service';

@Controller('api/film-rolls')
@PrivateApi(ERROR_CODES.FILM_ROLL_UNAVAILABLE)
export class FilmRollsController {
  constructor(private readonly rolls: FilmRollsService) {}
  @Get() list(@Session() session: UserSession) {
    return this.rolls.list(session.user.id);
  }
  @Get(':id') find(
    @Session() session: UserSession,
    @Param('id', { schema: z.uuid() }) id: string
  ) {
    return this.rolls.find(session.user.id, id);
  }
  @Post() create(
    @Session() session: UserSession,
    @Body({ schema: createFilmRollsSchema }) body: CreateFilmRolls
  ) {
    return this.rolls.create(session.user.id, body);
  }
  @Post(':id/actions')
  @HttpCode(200)
  action(
    @Session() session: UserSession,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: filmRollActionSchema }) body: FilmRollAction
  ) {
    return this.rolls.action(session.user.id, id, body);
  }
  @Put(':id') update(
    @Session() session: UserSession,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: updateFilmRollSchema }) body: UpdateFilmRoll
  ) {
    return this.rolls.update(session.user.id, id, body);
  }
  @Delete(':id') delete(
    @Session() session: UserSession,
    @Param('id', { schema: z.uuid() }) id: string,
    @Query('expectedVersion', { schema: z.coerce.number().int().positive() })
    version: number
  ) {
    return this.rolls.delete(session.user.id, id, version);
  }
}

@Controller('api/gear/cameras')
@PrivateApi(ERROR_CODES.FILM_ROLL_UNAVAILABLE)
export class CameraSessionsController {
  constructor(private readonly rolls: FilmRollsService) {}
  @Get(':id/sessions') sessions(
    @Session() session: UserSession,
    @Param('id', { schema: z.uuid() }) id: string
  ) {
    return this.rolls.cameraSessions(session.user.id, id);
  }
}
