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
import { Roles } from '@thallesp/nestjs-better-auth';
import { z } from 'zod';

import {
  type CreateMount,
  createMountSchema,
  type UpdateMount,
  updateMountSchema,
} from '@roll-bound/contracts';

import { PrivateApi } from '#/core/http/private-api.decorator';
import { GEAR_UNAVAILABLE } from '#/modules/gear/common/gear-write';

import { MountsService } from './mounts.service';

const itemId = z.uuid();
const expectedVersion = z.coerce.number().int().positive();

// Administrators only. A user gets 403 FORBIDDEN, and a signed-out request 401.
@Controller('api/admin/mounts')
@PrivateApi(GEAR_UNAVAILABLE)
@Roles(['admin'])
export class AdminMountsController {
  constructor(private readonly mounts: MountsService) {}

  @Get()
  list() {
    return this.mounts.listAdmin();
  }

  @Get(':id')
  findOne(@Param('id', { schema: itemId }) id: string) {
    return this.mounts.findOneAdmin(id);
  }

  @Post()
  create(@Body({ schema: createMountSchema }) body: CreateMount) {
    return this.mounts.create(body);
  }

  @Put(':id')
  update(
    @Param('id', { schema: itemId }) id: string,
    @Body({ schema: updateMountSchema }) body: UpdateMount
  ) {
    return this.mounts.update(id, body);
  }

  @Delete(':id')
  delete(
    @Param('id', { schema: itemId }) id: string,
    @Query('expectedVersion', { schema: expectedVersion }) version: number
  ) {
    return this.mounts.delete(id, version);
  }
}
