import { randomInt, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  desc,
  eq,
  inArray,
  isNull,
  lt,
  ne,
  or,
  type SQL,
  sql,
} from 'drizzle-orm';

import {
  type FilmRollAction,
  type FilmRollScanWrite,
  type CreateFilmRolls,
  formatsOfStock,
  type UpdateFilmRoll,
} from '@roll-bound/contracts';

import type { Database, Transaction } from '#/core/database/database.constants';
import {
  idInUse,
  invalidInput,
  notFound,
  staleVersion,
} from '#/core/http/api-error';
import { filmStocks } from '#/modules/film-stocks/film-stocks.table';
import { CamerasRepository } from '#/modules/gear/cameras/cameras.repository';
import { LensesRepository } from '#/modules/gear/lenses/lenses.repository';
import { mounts } from '#/modules/gear/mounts/mounts.table';
import { assertLabChoice } from '#/modules/labs/lab-choice';
import { labs } from '#/modules/labs/labs.table';
import { assertScannerChoice } from '#/modules/scanners/scanner-choice';
import { scanners } from '#/modules/scanners/scanners.table';

import { planAction, planRecord } from './film-roll-lifecycle';
import { filmRolls, filmRollSessions, filmRollScans } from './film-rolls.table';

const serverDay = () => new Date().toISOString().slice(0, 10);

@Injectable()
export class FilmRollsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly cameras: CamerasRepository,
    private readonly lenses: LensesRepository
  ) {}
  private toResponse(
    roll: typeof filmRolls.$inferSelect,
    stock: typeof filmStocks.$inferSelect,
    session: typeof filmRollSessions.$inferSelect | null,
    labName: string | null,
    scans: Awaited<ReturnType<FilmRollsService['readScans']>>
  ) {
    const {
      ownerId: _ownerId,
      createdAt,
      updatedAt: _updatedAt,
      deletedAt: _deletedAt,
      ...fields
    } = roll;
    return {
      ...fields,
      developmentLabName: labName,
      // The query may hold other rolls' scans.
      scans: scans
        .filter((scan) => scan.rollId === roll.id)
        .map(({ rollId: _rollId, ...scan }) => scan),
      loading: session && {
        id: session.id,
        cameraId: session.cameraId,
        cameraTitle: session.cameraTitle,
        cameraFormat: session.cameraFormat,
        cameraMountName: session.cameraMountName,
        lenses: session.lenses,
        loadedDate: session.loadedDate,
        unloadedDate: session.unloadedDate,
        exposedFrames: session.exposedFrames,
        shootingNotes: session.shootingNotes,
        open: session.open,
      },
      createdAt: createdAt.toISOString(),
      stock: {
        id: stock.id,
        brand: stock.brand,
        name: stock.name,
        manufacturer: stock.manufacturer,
        filmType: stock.filmType,
        status: stock.status,
      },
    };
  }
  /** The scans of the named rolls, in one query. */
  private async readScans(ownerId: string, rollIds: string[]) {
    const rows = await this.db
      .select({
        scan: filmRollScans,
        labName: labs.name,
        labStatus: labs.status,
        scannerName: scanners.name,
        scannerStatus: scanners.status,
      })
      .from(filmRollScans)
      .leftJoin(labs, eq(filmRollScans.labId, labs.id))
      .leftJoin(scanners, eq(filmRollScans.scannerId, scanners.id))
      .where(
        and(
          eq(filmRollScans.ownerId, ownerId),
          inArray(filmRollScans.rollId, rollIds),
          isNull(filmRollScans.deletedAt)
        )
      );
    return rows.map(({ scan, ...references }) => ({
      rollId: scan.rollId,
      id: scan.id,
      method: scan.method,
      labId: scan.labId,
      selfScanned: scan.selfScanned,
      scannerId: scan.scannerId,
      scanDate: scan.scanDate,
      cost: scan.cost,
      notes: scan.notes,
      ...references,
    }));
  }
  private async validateScan(
    transaction: Transaction,
    ownerId: string,
    scan: FilmRollScanWrite,
    developedDate: string | null,
    old?: typeof filmRollScans.$inferSelect
  ) {
    if (scan.labId)
      await assertLabChoice(
        transaction,
        ownerId,
        'labId',
        scan.labId,
        old?.labId
      );
    if (scan.scannerId)
      await assertScannerChoice(
        transaction,
        ownerId,
        'scannerId',
        scan.scannerId,
        old?.scannerId
      );
    if (scan.scanDate && developedDate && scan.scanDate < developedDate)
      throw invalidInput({
        scanDate: 'Enter a date on or after the developed date.',
      });
  }
  private async assertScansAfter(
    transaction: Transaction,
    ownerId: string,
    rollId: string,
    developedDate: string
  ) {
    const [earlierScan] = await transaction
      .select({ id: filmRollScans.id })
      .from(filmRollScans)
      .where(
        and(
          eq(filmRollScans.ownerId, ownerId),
          eq(filmRollScans.rollId, rollId),
          isNull(filmRollScans.deletedAt),
          lt(filmRollScans.scanDate, developedDate)
        )
      );
    if (earlierScan)
      throw invalidInput({
        developedDate: 'Enter a date on or before the scan dates.',
      });
  }
  async list(ownerId: string) {
    const rows = await this.db
      .select({
        roll: filmRolls,
        stock: filmStocks,
        session: filmRollSessions,
        labName: labs.name,
      })
      .from(filmRolls)
      .innerJoin(filmStocks, eq(filmRolls.filmStockId, filmStocks.id))
      .leftJoin(labs, eq(filmRolls.developmentLabId, labs.id))
      .leftJoin(
        filmRollSessions,
        and(
          eq(filmRollSessions.ownerId, filmRolls.ownerId),
          eq(filmRollSessions.rollId, filmRolls.id),
          isNull(filmRollSessions.deletedAt)
        )
      )
      .where(and(eq(filmRolls.ownerId, ownerId), isNull(filmRolls.deletedAt)));
    const scans = await this.readScans(
      ownerId,
      rows.map(({ roll }) => roll.id)
    );
    return rows.map(({ roll, stock, session, labName }) =>
      this.toResponse(roll, stock, session, labName, scans)
    );
  }
  async find(ownerId: string, id: string) {
    const [result] = await this.db
      .select({
        roll: filmRolls,
        stock: filmStocks,
        session: filmRollSessions,
        labName: labs.name,
      })
      .from(filmRolls)
      .innerJoin(filmStocks, eq(filmRolls.filmStockId, filmStocks.id))
      .leftJoin(labs, eq(filmRolls.developmentLabId, labs.id))
      .leftJoin(
        filmRollSessions,
        and(
          eq(filmRollSessions.ownerId, filmRolls.ownerId),
          eq(filmRollSessions.rollId, filmRolls.id),
          isNull(filmRollSessions.deletedAt)
        )
      )
      .where(
        and(
          eq(filmRolls.ownerId, ownerId),
          eq(filmRolls.id, id),
          isNull(filmRolls.deletedAt)
        )
      );
    if (!result) throw notFound('roll');
    return this.toResponse(
      result.roll,
      result.stock,
      result.session,
      result.labName,
      await this.readScans(ownerId, [id])
    );
  }
  private async validateStock(
    transaction: Transaction,
    ownerId: string,
    stockId: string,
    format: string,
    old?: { filmStockId: string; format: string }
  ) {
    const [stock] = await transaction
      .select()
      .from(filmStocks)
      .where(
        and(
          eq(filmStocks.id, stockId),
          isNull(filmStocks.deletedAt),
          or(eq(filmStocks.scope, 'public'), eq(filmStocks.ownerId, ownerId))
        )
      )
      .for('share');
    if (!stock || (stock.status !== 'active' && old?.filmStockId !== stockId))
      throw invalidInput({ filmStockId: 'Choose an available film stock.' });
    if (old?.filmStockId === stockId && old.format === format) return;
    const formats = formatsOfStock(stock);
    if (!formats.includes(format))
      throw invalidInput({ format: 'Choose a format offered by this stock.' });
  }
  /** The open sessions of the owner that match. */
  private openSessions(
    transaction: Transaction,
    ownerId: string,
    where: SQL | undefined
  ) {
    return transaction
      .select()
      .from(filmRollSessions)
      .where(
        and(
          eq(filmRollSessions.ownerId, ownerId),
          eq(filmRollSessions.open, true),
          isNull(filmRollSessions.deletedAt),
          where
        )
      );
  }
  /** Locks the camera of a roll's loading record and says whether another roll is in it. */
  private async readCamera(
    transaction: Transaction,
    ownerId: string,
    cameraId: string,
    rollId?: string
  ) {
    const camera = await this.cameras.captureForRoll(
      transaction,
      ownerId,
      cameraId
    );
    if (!camera) return;
    const [elsewhere] = await this.openSessions(
      transaction,
      ownerId,
      and(
        eq(filmRollSessions.cameraId, camera.id),
        rollId ? ne(filmRollSessions.rollId, rollId) : undefined
      )
    );
    return { ...camera, inUse: !!elsewhere };
  }
  private async mountName(transaction: Transaction, id: string | null) {
    if (!id) return null;
    const [mount] = await transaction
      .select({ name: mounts.name })
      .from(mounts)
      .where(and(eq(mounts.id, id), isNull(mounts.deletedAt)));
    return mount?.name ?? null;
  }
  /**
   * The lenses of a loading record, as they are named now. A lens already in
   * `recorded` stays as it was recorded. A closed record of the past may name a
   * lens that is no longer owned.
   */
  private async captureLenses(
    transaction: Transaction,
    ownerId: string,
    camera: { lensType: string },
    lensIds: string[],
    {
      recorded = [],
      anyOwnership = false,
    }: {
      recorded?: (typeof filmRollSessions.$inferSelect)['lenses'];
      anyOwnership?: boolean;
    } = {}
  ) {
    const captured = [];
    for (const lensId of lensIds) {
      const kept = recorded.find((item) => item.id === lensId);
      if (kept) {
        captured.push(kept);
        continue;
      }
      const lens = await this.lenses.captureForRoll(
        transaction,
        ownerId,
        lensId
      );
      if (
        camera.lensType !== 'interchangeable' ||
        !lens ||
        (!anyOwnership && lens.ownership !== 'owned')
      )
        throw invalidInput({ lensIds: 'Choose owned lenses.' });
      await this.lenses.markUsedOnRoll(transaction, ownerId, lens.id);
      captured.push({
        id: lens.id,
        title: lens.nickname ?? `${lens.brand} ${lens.model}`,
        mountName: await this.mountName(transaction, lens.mountId),
      });
    }
    return captured;
  }
  private async addSession(
    transaction: Transaction,
    ownerId: string,
    rollId: string,
    camera: NonNullable<
      Awaited<ReturnType<CamerasRepository['captureForRoll']>>
    >,
    values: Omit<
      typeof filmRollSessions.$inferInsert,
      | 'ownerId'
      | 'rollId'
      | 'cameraId'
      | 'cameraTitle'
      | 'cameraFormat'
      | 'cameraMountName'
      | 'lenses'
      | 'lensId'
      | 'lensTitle'
      | 'lensMountName'
    >,
    lensIds: string[] = []
  ) {
    const lenses = await this.captureLenses(
      transaction,
      ownerId,
      camera,
      lensIds,
      { anyOwnership: !values.open }
    );
    await this.cameras.markUsedOnRoll(transaction, ownerId, camera.id);
    const inserted = await transaction
      .insert(filmRollSessions)
      .values({
        ...values,
        ownerId,
        rollId,
        cameraId: camera.id,
        cameraTitle: camera.nickname ?? `${camera.brand} ${camera.model}`,
        cameraFormat: camera.format,
        cameraMountName: await this.mountName(transaction, camera.mountId),
        lenses,
      })
      .onConflictDoNothing()
      .returning({ id: filmRollSessions.id });
    if (!inserted.length) throw idInUse('roll');
  }
  async create(ownerId: string, input: CreateFilmRolls) {
    const { ids, loading, scans, ...fields } = input;
    await this.db.transaction(async (transaction) => {
      await this.validateStock(
        transaction,
        ownerId,
        fields.filmStockId,
        fields.format
      );
      if (fields.developmentLabId)
        await assertLabChoice(
          transaction,
          ownerId,
          'developmentLabId',
          fields.developmentLabId
        );
      for (const scan of scans)
        await this.validateScan(
          transaction,
          ownerId,
          scan,
          fields.developedDate
        );
      const camera =
        loading &&
        (await this.readCamera(transaction, ownerId, loading.cameraId));
      const plan = planRecord(
        { saved: null, camera: camera ?? undefined, today: serverDay() },
        { status: fields.status, format: fields.format, loading }
      );
      for (const id of ids) {
        let inserted = false;
        for (let attempt = 0; attempt < 10; attempt += 1) {
          const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
          const shortId = Array.from(
            { length: 6 },
            () => alphabet[randomInt(alphabet.length)]
          ).join('');
          const result = await transaction
            .insert(filmRolls)
            .values({ ...fields, ownerId, id, shortId })
            .onConflictDoNothing()
            .returning({ id: filmRolls.id });
          if (result.length) {
            inserted = true;
            break;
          }
          const [existing] = await transaction
            .select({ id: filmRolls.id })
            .from(filmRolls)
            .where(and(eq(filmRolls.ownerId, ownerId), eq(filmRolls.id, id)));
          if (existing) throw idInUse('roll');
        }
        if (!inserted)
          throw new Error('Could not generate a unique roll short ID.');
        if (camera && plan.session)
          await this.addSession(transaction, ownerId, id, camera, {
            ...plan.session,
            id: randomUUID(),
          });
        // Ids are the server's: a retry is matched on the client's roll ids.
        for (const scan of scans)
          await transaction
            .insert(filmRollScans)
            .values({ ...scan, id: randomUUID(), ownerId, rollId: id });
      }
    });
    return Promise.all(ids.map((id) => this.find(ownerId, id)));
  }
  async update(
    ownerId: string,
    id: string,
    { expectedVersion, loading, scans, ...fields }: UpdateFilmRoll
  ) {
    await this.db.transaction(async (transaction) => {
      const [roll] = await transaction
        .select()
        .from(filmRolls)
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        )
        .for('update');
      if (!roll) throw notFound('roll');
      if (roll.version !== expectedVersion) throw staleVersion('roll');
      await this.validateStock(
        transaction,
        ownerId,
        fields.filmStockId,
        fields.format,
        roll
      );
      if (fields.developmentLabId)
        await assertLabChoice(
          transaction,
          ownerId,
          'developmentLabId',
          fields.developmentLabId,
          roll.developmentLabId
        );
      const [saved] = await transaction
        .select()
        .from(filmRollSessions)
        .where(
          and(
            eq(filmRollSessions.ownerId, ownerId),
            eq(filmRollSessions.rollId, id),
            isNull(filmRollSessions.deletedAt)
          )
        );
      const cameraId = saved?.cameraId ?? loading?.cameraId;
      const camera = cameraId
        ? await this.readCamera(transaction, ownerId, cameraId, id)
        : undefined;
      const plan = planRecord(
        { saved: saved ?? null, camera, today: serverDay() },
        { status: fields.status, format: fields.format, loading }
      );
      const lensIds = loading?.lensIds;
      const lenses =
        saved && lensIds
          ? await this.captureLenses(
              transaction,
              ownerId,
              (await this.cameras.captureForRoll(
                transaction,
                ownerId,
                saved.cameraId
              ))!,
              lensIds,
              {
                recorded: saved.lenses,
                anyOwnership: fields.status !== 'loaded',
              }
            )
          : undefined;
      if (saved && (plan.session || lenses))
        await transaction
          .update(filmRollSessions)
          .set({ ...plan.session, ...(lenses && { lenses }) })
          .where(
            and(
              eq(filmRollSessions.ownerId, ownerId),
              eq(filmRollSessions.id, saved.id),
              isNull(filmRollSessions.deletedAt)
            )
          );
      else if (plan.session && camera)
        await this.addSession(
          transaction,
          ownerId,
          id,
          camera,
          { ...plan.session, id: randomUUID() },
          lensIds
        );

      // A new developed date must still precede the scans this save leaves alone.
      if (scans === undefined && fields.developedDate)
        await this.assertScansAfter(
          transaction,
          ownerId,
          id,
          fields.developedDate
        );
      if (scans !== undefined) {
        const existing = await transaction
          .select()
          .from(filmRollScans)
          .where(
            and(
              eq(filmRollScans.ownerId, ownerId),
              eq(filmRollScans.rollId, id),
              isNull(filmRollScans.deletedAt)
            )
          );
        if (new Set(scans.map((scan) => scan.id)).size !== scans.length)
          throw invalidInput({ scans: 'Scan IDs must be unique.' });
        for (const scan of scans) {
          const old = existing.find((item) => item.id === scan.id);
          await this.validateScan(
            transaction,
            ownerId,
            scan,
            fields.developedDate,
            old
          );
          if (old)
            await transaction
              .update(filmRollScans)
              .set({ ...scan, updatedAt: new Date() })
              .where(
                and(
                  eq(filmRollScans.ownerId, ownerId),
                  eq(filmRollScans.id, scan.id),
                  isNull(filmRollScans.deletedAt)
                )
              );
          else {
            const inserted = await transaction
              .insert(filmRollScans)
              .values({ ...scan, ownerId, rollId: id })
              .onConflictDoNothing()
              .returning({ id: filmRollScans.id });
            if (!inserted.length) throw idInUse('roll');
          }
        }
        for (const old of existing.filter(
          (item) => !scans.some((scan) => scan.id === item.id)
        ))
          await transaction
            .update(filmRollScans)
            .set({ deletedAt: new Date() })
            .where(
              and(
                eq(filmRollScans.ownerId, ownerId),
                eq(filmRollScans.id, old.id),
                isNull(filmRollScans.deletedAt)
              )
            );
      }

      await transaction
        .update(filmRolls)
        .set({ ...fields, version: sql`${filmRolls.version} + 1` })
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        );
    });
    return this.find(ownerId, id);
  }
  async cameraSessions(ownerId: string, id: string) {
    if (!(await this.cameras.findOne(ownerId, id))) throw notFound('roll');
    const rows = await this.db
      .select({ session: filmRollSessions, roll: filmRolls, stock: filmStocks })
      .from(filmRollSessions)
      .innerJoin(
        filmRolls,
        and(
          eq(filmRollSessions.ownerId, filmRolls.ownerId),
          eq(filmRollSessions.rollId, filmRolls.id),
          isNull(filmRolls.deletedAt)
        )
      )
      .innerJoin(filmStocks, eq(filmRolls.filmStockId, filmStocks.id))
      .where(
        and(
          eq(filmRollSessions.ownerId, ownerId),
          eq(filmRollSessions.cameraId, id),
          isNull(filmRollSessions.deletedAt)
        )
      )
      .orderBy(
        desc(filmRollSessions.open),
        // By when the film was in the camera: a past loading can be recorded late.
        sql`coalesce(${filmRollSessions.loadedDate}, ${filmRollSessions.unloadedDate}) desc nulls last`,
        desc(filmRollSessions.createdAt)
      );
    return rows.map(({ session, roll, stock }) => ({
      id: session.id,
      rollId: roll.id,
      rollTitle: `${stock.brand} ${stock.name} · ${roll.format}`,
      loadedDate: session.loadedDate,
      unloadedDate: session.unloadedDate,
      exposedFrames: session.exposedFrames,
      shootingNotes: session.shootingNotes,
      open: session.open,
    }));
  }
  async action(ownerId: string, id: string, input: FilmRollAction) {
    await this.db.transaction(async (transaction) => {
      const [roll] = await transaction
        .select()
        .from(filmRolls)
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        )
        .for('update');
      if (!roll) throw notFound('roll');
      if (roll.version !== input.expectedVersion) throw staleVersion('roll');

      const [session] =
        roll.status === 'loaded'
          ? await this.openSessions(
              transaction,
              ownerId,
              eq(filmRollSessions.rollId, id)
            )
          : [];
      const camera =
        input.action === 'load'
          ? await this.readCamera(transaction, ownerId, input.cameraId)
          : undefined;

      const plan = planAction(
        {
          roll,
          session: session ?? null,
          camera,
          today: serverDay(),
        },
        input
      );

      if (plan.closeSession && session) {
        await this.cameras.captureForRoll(
          transaction,
          ownerId,
          session.cameraId
        );
        await transaction
          .update(filmRollSessions)
          .set({ open: false, ...plan.closeSession })
          .where(
            and(
              eq(filmRollSessions.ownerId, ownerId),
              eq(filmRollSessions.id, session.id),
              isNull(filmRollSessions.deletedAt)
            )
          );
      }
      if (input.action === 'changeLenses' && session) {
        const loaded = await this.cameras.captureForRoll(
          transaction,
          ownerId,
          session.cameraId
        );
        await transaction
          .update(filmRollSessions)
          .set({
            lenses: await this.captureLenses(
              transaction,
              ownerId,
              loaded!,
              input.lensIds
            ),
          })
          .where(
            and(
              eq(filmRollSessions.ownerId, ownerId),
              eq(filmRollSessions.id, session.id),
              isNull(filmRollSessions.deletedAt)
            )
          );
      }
      if (input.action === 'load' && camera)
        await this.addSession(
          transaction,
          ownerId,
          id,
          camera,
          { id: input.sessionId, loadedDate: input.loadedDate, open: true },
          input.lensIds
        );
      if (input.action === 'addScan') {
        await this.validateScan(
          transaction,
          ownerId,
          input.scan,
          roll.developedDate
        );
        const inserted = await transaction
          .insert(filmRollScans)
          .values({ ...input.scan, ownerId, rollId: id })
          .onConflictDoNothing()
          .returning({ id: filmRollScans.id });
        if (!inserted.length) throw idInUse('roll');
      }
      const development =
        input.action === 'sendToLab' || input.action === 'markDeveloped'
          ? input
          : null;
      if (development?.developmentLabId) {
        await assertLabChoice(
          transaction,
          ownerId,
          'developmentLabId',
          development.developmentLabId,
          roll.developmentLabId
        );
      }
      if (development?.selfDeveloped && development.developmentLabId)
        throw invalidInput({
          developmentLabId: 'Choose a lab or self-development.',
        });
      if (
        development?.submissionDate &&
        development.developedDate &&
        development.developedDate < development.submissionDate
      )
        throw invalidInput({
          developedDate: 'Enter a date on or after the submission date.',
        });
      if (development?.developedDate)
        await this.assertScansAfter(
          transaction,
          ownerId,
          id,
          development.developedDate
        );
      await transaction
        .update(filmRolls)
        .set({
          ...(development && {
            developmentLabId: development.developmentLabId,
            selfDeveloped: development.selfDeveloped,
            submissionDate: development.submissionDate,
            process: development.process,
            pushPull: development.pushPull,
            negativeCode: development.negativeCode,
            processingNotes: development.processingNotes,
            developedDate: development.developedDate,
            processingCost: development.processingCost,
          }),
          status: plan.status,
          notes: plan.notes,
          shootingIso: plan.shootingIso,
          version: sql`${filmRolls.version} + 1`,
        })
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        );
    });
    return this.find(ownerId, id);
  }
  async delete(ownerId: string, id: string, expectedVersion: number) {
    await this.db.transaction(async (transaction) => {
      const [roll] = await transaction
        .select()
        .from(filmRolls)
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        )
        .for('update');
      if (!roll) throw notFound('roll');
      if (roll.version !== expectedVersion) throw staleVersion('roll');
      const [session] = await transaction
        .select()
        .from(filmRollSessions)
        .where(
          and(
            eq(filmRollSessions.ownerId, ownerId),
            eq(filmRollSessions.rollId, id),
            eq(filmRollSessions.open, true),
            isNull(filmRollSessions.deletedAt)
          )
        );
      if (session)
        await this.cameras.captureForRoll(
          transaction,
          ownerId,
          session.cameraId
        );
      await transaction
        .update(filmRollSessions)
        .set({ deletedAt: new Date(), open: false })
        .where(
          and(
            eq(filmRollSessions.ownerId, ownerId),
            eq(filmRollSessions.rollId, id),
            isNull(filmRollSessions.deletedAt)
          )
        );
      await transaction
        .update(filmRolls)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        );
    });
    return { id };
  }
}
