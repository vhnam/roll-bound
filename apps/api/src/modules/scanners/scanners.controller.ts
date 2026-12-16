import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { z } from 'zod';

import {
  type CreateScanner,
  createScannerSchema,
  ERROR_CODES,
  type UpdateScanner,
  updateScannerSchema,
} from '@roll-bound/contracts';

import { PrivateApi } from '#/core/http/private-api.decorator';

import { ScannersService } from './scanners.service';

const itemId = z.uuid();

@Controller('api/scanners')
@PrivateApi(ERROR_CODES.SCANNER_UNAVAILABLE)
export class ScannersController {
  constructor(private readonly scanners: ScannersService) {}

  @Get()
  list(@Session() session: UserSession) {
    return this.scanners.list(session.user.id);
  }

  @Get(':id')
  findOne(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string
  ) {
    return this.scanners.detail(session.user.id, id);
  }

  @Post()
  create(
    @Session() session: UserSession,
    @Body({ schema: createScannerSchema }) body: CreateScanner
  ) {
    return this.scanners.create(session.user.id, body);
  }

  @Put(':id')
  update(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string,
    @Body({ schema: updateScannerSchema }) body: UpdateScanner
  ) {
    return this.scanners.update(session.user.id, id, body);
  }
}
