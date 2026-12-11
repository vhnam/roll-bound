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
  type CreateCamera,
  createCameraSchema,
  type UpdateCamera,
  updateCameraSchema,
} from '@roll-bound/contracts';

import { PrivateApi } from '#/core/http/private-api.decorator';
import { GEAR_UNAVAILABLE } from '#/modules/gear/common/gear-write';

import { CamerasService } from './cameras.service';

const itemId = z.uuid();
const expectedVersion = z.coerce.number().int().positive();

@Controller('api/gear/cameras')
@PrivateApi(GEAR_UNAVAILABLE)
export class CamerasController {
  constructor(private readonly cameras: CamerasService) {}

  @Get()
  list(@Session() session: UserSession) {
    return this.cameras.list(session.user.id);
  }

  @Get(':id')
  findOne(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string
  ) {
    return this.cameras.findOne(session.user.id, id);
  }

  @Post()
  create(
    @Session() session: UserSession,
    @Body({ schema: createCameraSchema }) body: CreateCamera
  ) {
    return this.cameras.create(session.user.id, body);
  }

  @Put(':id')
  update(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string,
    @Body({ schema: updateCameraSchema }) body: UpdateCamera
  ) {
    return this.cameras.update(session.user.id, id, body);
  }

  @Delete(':id')
  delete(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string,
    @Query('expectedVersion', { schema: expectedVersion }) version: number
  ) {
    return this.cameras.delete(session.user.id, id, version);
  }
}
