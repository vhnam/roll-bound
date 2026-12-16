import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { DrizzleQueryError } from 'drizzle-orm';

import {
  type CreateLab,
  ERROR_CODES,
  type Lab,
  type UpdateLab,
} from '@roll-bound/contracts';

import type { Database } from '#/core/database/database.constants';
import { ApiError } from '#/core/http/api-error';

import { LabsRepository } from './labs.repository';

const UNIQUE_VIOLATION = '23505';

function asConflict(error: unknown): unknown {
  if (
    error instanceof DrizzleQueryError &&
    (error.cause as { code?: string } | undefined)?.code === UNIQUE_VIOLATION
  ) {
    return new ApiError(
      HttpStatus.CONFLICT,
      ERROR_CODES.ID_IN_USE,
      'A lab with this ID already exists.'
    );
  }
  return error;
}

function notFound() {
  return new ApiError(
    HttpStatus.NOT_FOUND,
    ERROR_CODES.NOT_FOUND,
    'This lab was not found.'
  );
}

function staleVersion() {
  return new ApiError(
    HttpStatus.CONFLICT,
    ERROR_CODES.STALE_VERSION,
    'This lab was changed since you opened it.'
  );
}

// The table checks keep stored values inside the contract's lists.
const toResponse = (lab: object) => lab as Lab;

@Injectable()
export class LabsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly labs: LabsRepository
  ) {}

  async list(ownerId: string): Promise<Lab[]> {
    return (await this.labs.findAll(ownerId)).map(toResponse);
  }

  async listPublic(): Promise<Lab[]> {
    return (await this.labs.findAllPublic()).map(toResponse);
  }

  async findOne(ownerId: string | null, id: string): Promise<Lab> {
    const lab = await this.labs.findOne(ownerId, id);
    if (!lab) throw notFound();
    return toResponse(lab);
  }

  create(ownerId: string, input: CreateLab) {
    return this.createLab(ownerId, input);
  }

  createPublic(input: CreateLab) {
    return this.createLab(null, input);
  }

  private async createLab(ownerId: string | null, { id, ...input }: CreateLab) {
    try {
      await this.db.transaction((transaction) =>
        this.labs.insert(transaction, ownerId, id, input)
      );
    } catch (error) {
      throw asConflict(error);
    }
    return this.findOne(ownerId, id);
  }

  update(ownerId: string, id: string, input: UpdateLab) {
    return this.updateLab(ownerId, id, input);
  }

  updatePublic(id: string, input: UpdateLab) {
    return this.updateLab(null, id, input);
  }

  private async updateLab(
    ownerId: string | null,
    id: string,
    { expectedVersion, ...input }: UpdateLab
  ) {
    await this.db.transaction(async (transaction) => {
      const current = await this.labs.lock(transaction, ownerId, id);
      if (!current) throw notFound();
      if (current.version !== expectedVersion) throw staleVersion();
      await this.labs.update(transaction, ownerId, id, input);
    });
    return this.findOne(ownerId, id);
  }
}
