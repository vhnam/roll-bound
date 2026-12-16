import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { Roles } from '@thallesp/nestjs-better-auth';
import { z } from 'zod';

import {
  type CreateLab,
  createLabSchema,
  ERROR_CODES,
  type UpdateLab,
  updateLabSchema,
} from '@roll-bound/contracts';

import { PrivateApi } from '#/core/http/private-api.decorator';

import { LabsService } from './labs.service';

@Controller('api/admin/labs')
@PrivateApi(ERROR_CODES.LAB_UNAVAILABLE)
@Roles(['admin'])
export class AdminLabsController {
  constructor(private readonly labs: LabsService) {}

  @Get()
  list() {
    return this.labs.listPublic();
  }

  @Post()
  create(@Body({ schema: createLabSchema }) body: CreateLab) {
    return this.labs.createPublic(body);
  }

  @Get(':id')
  findOne(@Param('id', { schema: z.uuid() }) id: string) {
    return this.labs.findOne(null, id);
  }

  @Put(':id')
  update(
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: updateLabSchema }) body: UpdateLab
  ) {
    return this.labs.updatePublic(id, body);
  }
}
