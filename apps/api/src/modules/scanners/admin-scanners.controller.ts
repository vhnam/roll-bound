import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { Roles } from '@thallesp/nestjs-better-auth';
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

@Controller('api/admin/scanners')
@PrivateApi(ERROR_CODES.SCANNER_UNAVAILABLE)
@Roles(['admin'])
export class AdminScannersController {
  constructor(private readonly scanners: ScannersService) {}

  @Get()
  list() {
    return this.scanners.listPublic();
  }

  @Get(':id')
  detail(@Param('id', { schema: z.uuid() }) id: string) {
    return this.scanners.findOne(null, id);
  }

  @Post()
  create(@Body({ schema: createScannerSchema }) body: CreateScanner) {
    return this.scanners.createPublic(body);
  }

  @Put(':id')
  update(
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: updateScannerSchema }) body: UpdateScanner
  ) {
    return this.scanners.updatePublic(id, body);
  }
}
