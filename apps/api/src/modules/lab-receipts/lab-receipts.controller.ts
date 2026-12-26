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
  type CreateLabReceipt,
  createLabReceiptSchema,
  ERROR_CODES,
  type UpdateLabReceipt,
  updateLabReceiptSchema,
} from '@roll-bound/contracts';

import { PrivateApi } from '#/core/http/private-api.decorator';

import { LabReceiptsService } from './lab-receipts.service';

const itemId = z.uuid();

@Controller('api/lab-receipts')
@PrivateApi(ERROR_CODES.RECEIPT_UNAVAILABLE)
export class LabReceiptsController {
  constructor(private readonly receipts: LabReceiptsService) {}

  @Get()
  list(@Session() session: UserSession) {
    return this.receipts.list(session.user.id);
  }

  @Get(':id')
  findOne(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string
  ) {
    return this.receipts.findOne(session.user.id, id);
  }

  @Post()
  create(
    @Session() session: UserSession,
    @Body({ schema: createLabReceiptSchema }) body: CreateLabReceipt
  ) {
    return this.receipts.create(session.user.id, body);
  }

  @Put(':id')
  update(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string,
    @Body({ schema: updateLabReceiptSchema }) body: UpdateLabReceipt
  ) {
    return this.receipts.update(session.user.id, id, body);
  }

  @Delete(':id')
  delete(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string,
    @Query('expectedVersion', { schema: z.coerce.number().int().positive() })
    expectedVersion: number
  ) {
    return this.receipts.delete(session.user.id, id, expectedVersion);
  }
}
