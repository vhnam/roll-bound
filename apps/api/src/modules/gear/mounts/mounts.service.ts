import { Injectable } from '@nestjs/common';

import { FILM_FORMATS, MOUNT_FORMATS, type Mount } from '@roll-bound/contracts';

import type { Executor } from '#/core/database/database.constants';
import { invalidInput } from '#/core/http/api-error';
import { unknownMount } from '#/modules/gear/common/gear-write';

import { MountsRepository } from './mounts.repository';

type Format = (typeof FILM_FORMATS)[number];
type MountFormat = (typeof MOUNT_FORMATS)[number];

function isMountFormat(format: Format): format is MountFormat {
  return (MOUNT_FORMATS as readonly string[]).includes(format);
}

@Injectable()
export class MountsService {
  constructor(private readonly mounts: MountsRepository) {}

  // The picker shows the active mounts; retired ones are returned so that saved gear
  // can still show its mount. Other is added by the form and is not a mount.
  list(): Promise<Mount[]> {
    return this.mounts.findAll();
  }

  // Null is Other. A retired mount stays valid only on gear that already has it.
  // With a camera's format, a mount must list it, except for "perBack" and "other".
  // That check is skipped on an edit that changes neither the format nor the mount,
  // so a later change to the mount list never blocks other edits.
  async assertSelectable(
    executor: Executor,
    mountId: string | null,
    current: { mountId: string | null; format?: Format } | null,
    format?: Format
  ) {
    if (mountId === null) {
      return;
    }
    const mount = await this.mounts.findForWrite(executor, mountId);
    if (
      !mount ||
      (mount.status === 'retired' && mountId !== current?.mountId)
    ) {
      throw unknownMount();
    }

    const unchanged =
      current !== null &&
      mountId === current.mountId &&
      format === current.format;
    if (
      format === undefined ||
      unchanged ||
      !isMountFormat(format) ||
      mount.formats.includes(format)
    ) {
      return;
    }
    throw invalidInput({
      mountId: `This mount is not used with ${format}. Choose another mount.`,
    });
  }
}
