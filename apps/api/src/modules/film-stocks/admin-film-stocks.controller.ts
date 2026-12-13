import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { Roles } from '@thallesp/nestjs-better-auth';
import { z } from 'zod';

import {
  type CreateFilmStock,
  createFilmStockSchema,
  ERROR_CODES,
  type UpdateFilmStock,
  updateFilmStockSchema,
} from '@roll-bound/contracts';

import { PrivateApi } from '#/core/http/private-api.decorator';

import { FilmStocksService } from './film-stocks.service';

@Controller('api/admin/film-stocks')
@PrivateApi(ERROR_CODES.FILM_STOCK_UNAVAILABLE)
@Roles(['admin'])
export class AdminFilmStocksController {
  constructor(private readonly stocks: FilmStocksService) {}

  @Get()
  list() {
    return this.stocks.listPublic();
  }

  @Post()
  create(@Body({ schema: createFilmStockSchema }) body: CreateFilmStock) {
    return this.stocks.createPublic(body);
  }

  @Get(':id')
  findOne(@Param('id', { schema: z.uuid() }) id: string) {
    return this.stocks.findOne(null, id);
  }

  @Put(':id')
  update(
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: updateFilmStockSchema }) body: UpdateFilmStock
  ) {
    return this.stocks.updatePublic(id, body);
  }
}
