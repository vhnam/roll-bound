import {
  Body,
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
  type CreateLens,
  createLensSchema,
  type UpdateLens,
  updateLensSchema,
} from '@roll-bound/contracts';

import { PrivateApi } from '#/core/http/private-api.decorator';
import { GEAR_UNAVAILABLE } from '#/modules/gear/common/gear-write';

import { LensesService } from './lenses.service';

const itemId = z.uuid();
const expectedVersion = z.coerce.number().int().positive();

@Controller('api/gear/lenses')
@PrivateApi(GEAR_UNAVAILABLE)
export class LensesController {
  constructor(private readonly lenses: LensesService) {}

  @Get()
  list(@Session() session: UserSession) {
    return this.lenses.list(session.user.id);
  }

  @Get(':id')
  findOne(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string
  ) {
    return this.lenses.findOne(session.user.id, id);
  }

  @Post()
  create(
    @Session() session: UserSession,
    @Body({ schema: createLensSchema }) body: CreateLens
  ) {
    return this.lenses.create(session.user.id, body);
  }

  @Put(':id')
  update(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string,
    @Body({ schema: updateLensSchema }) body: UpdateLens
  ) {
    return this.lenses.update(session.user.id, id, body);
  }

  @Delete(':id')
  delete(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string,
    @Query('expectedVersion', { schema: expectedVersion }) version: number
  ) {
    return this.lenses.delete(session.user.id, id, version);
  }
}
