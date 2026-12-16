import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { z } from 'zod';

import {
  type CreateLab,
  createLabSchema,
  ERROR_CODES,
  type SaveLabPreference,
  saveLabPreferenceSchema,
  type UpdateLab,
  updateLabSchema,
} from '@roll-bound/contracts';

import { PrivateApi } from '#/core/http/private-api.decorator';

import { LabsService } from './labs.service';

const itemId = z.uuid();

@Controller('api/labs')
@PrivateApi(ERROR_CODES.LAB_UNAVAILABLE)
export class LabsController {
  constructor(private readonly labs: LabsService) {}

  @Get()
  list(@Session() session: UserSession) {
    return this.labs.list(session.user.id);
  }

  @Get(':id')
  findOne(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string
  ) {
    return this.labs.detail(session.user.id, id);
  }

  @Post()
  create(
    @Session() session: UserSession,
    @Body({ schema: createLabSchema }) body: CreateLab
  ) {
    return this.labs.create(session.user.id, body);
  }

  @Put(':id')
  update(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string,
    @Body({ schema: updateLabSchema }) body: UpdateLab
  ) {
    return this.labs.update(session.user.id, id, body);
  }

  @Put(':id/preference')
  savePreference(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string,
    @Body({ schema: saveLabPreferenceSchema }) body: SaveLabPreference
  ) {
    return this.labs.savePreference(session.user.id, id, body);
  }
}
