import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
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

const itemId = z.uuid();

@Controller('api/film-stocks')
@PrivateApi(ERROR_CODES.FILM_STOCK_UNAVAILABLE)
export class FilmStocksController {
  constructor(private readonly stocks: FilmStocksService) {}

  @Get()
  list(@Session() session: UserSession) {
    return this.stocks.list(session.user.id);
  }

  @Get(':id')
  findOne(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string
  ) {
    return this.stocks.findOne(session.user.id, id);
  }

  @Post()
  create(
    @Session() session: UserSession,
    @Body({ schema: createFilmStockSchema }) body: CreateFilmStock
  ) {
    return this.stocks.create(session.user.id, body);
  }

  @Put(':id')
  update(
    @Session() session: UserSession,
    @Param('id', { schema: itemId }) id: string,
    @Body({ schema: updateFilmStockSchema }) body: UpdateFilmStock
  ) {
    return this.stocks.update(session.user.id, id, body);
  }
}
