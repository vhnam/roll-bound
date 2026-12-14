import { Module } from '@nestjs/common';

import { AdminFilmStocksController } from './admin-film-stocks.controller';
import { FilmStocksController } from './film-stocks.controller';
import { FilmStocksRepository } from './film-stocks.repository';
import { FilmStocksService } from './film-stocks.service';

@Module({
  controllers: [FilmStocksController, AdminFilmStocksController],
  providers: [FilmStocksRepository, FilmStocksService],
})
export class FilmStocksModule {}
