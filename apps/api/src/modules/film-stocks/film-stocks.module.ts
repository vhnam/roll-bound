import { Module } from '@nestjs/common';

import { FilmStocksController } from './film-stocks.controller';
import { FilmStocksRepository } from './film-stocks.repository';
import { FilmStocksService } from './film-stocks.service';

@Module({
  controllers: [FilmStocksController],
  providers: [FilmStocksRepository, FilmStocksService],
})
export class FilmStocksModule {}
