import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';

import {
  type AdminScanner,
  type CreateScanner,
  type Scanner,
  type UpdateScanner,
} from '@roll-bound/contracts';

import type { Database } from '#/core/database/database.constants';
import { isUniqueViolation } from '#/core/database/unique-violation';
import { idInUse, notFound, staleVersion } from '#/core/http/api-error';

import { ScannersRepository } from './scanners.repository';

const asConflict = (error: unknown) =>
  isUniqueViolation(error) ? idInUse('scanner') : error;

// The table checks keep stored values inside the contract's lists.
const toResponse = (scanner: object) => scanner as Scanner;

@Injectable()
export class ScannersService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly scanners: ScannersRepository
  ) {}

  async list(ownerId: string): Promise<Scanner[]> {
    return (await this.scanners.findAll(ownerId)).map(toResponse);
  }

  detail(ownerId: string, id: string) {
    return this.findOne(ownerId, id);
  }

  async listPublic(): Promise<AdminScanner[]> {
    return (await this.scanners.findAllPublic()).map((scanner) => ({
      ...toResponse(scanner),
      labCount: scanner.labCount,
      scanCount: scanner.scanCount,
    }));
  }

  async findOne(ownerId: string | null, id: string): Promise<Scanner> {
    const scanner = await this.scanners.findOne(ownerId, id);
    if (!scanner) throw notFound('scanner');
    return toResponse(scanner);
  }

  create(ownerId: string, input: CreateScanner) {
    return this.createScanner(ownerId, input);
  }

  createPublic(input: CreateScanner) {
    return this.createScanner(null, input);
  }

  private async createScanner(
    ownerId: string | null,
    { id, ...input }: CreateScanner
  ) {
    try {
      await this.db.transaction((transaction) =>
        this.scanners.insert(transaction, ownerId, id, input)
      );
    } catch (error) {
      throw asConflict(error);
    }
    return this.findOne(ownerId, id);
  }

  update(ownerId: string, id: string, input: UpdateScanner) {
    return this.updateScanner(ownerId, id, input);
  }

  updatePublic(id: string, input: UpdateScanner) {
    return this.updateScanner(null, id, input);
  }

  private async updateScanner(
    ownerId: string | null,
    id: string,
    { expectedVersion, ...input }: UpdateScanner
  ) {
    await this.db.transaction(async (transaction) => {
      const current = await this.scanners.lock(transaction, ownerId, id);
      if (!current) throw notFound('scanner');
      if (current.version !== expectedVersion) throw staleVersion('scanner');
      await this.scanners.update(transaction, ownerId, id, input);
    });
    return this.findOne(ownerId, id);
  }
}
