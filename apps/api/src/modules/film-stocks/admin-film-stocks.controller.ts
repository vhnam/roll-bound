import { Body, Controller, Get, Post } from '@nestjs/common';
import { Roles } from '@thallesp/nestjs-better-auth';

import {
  type CreateFilmStock,
  createFilmStockSchema,
  ERROR_CODES,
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
}
