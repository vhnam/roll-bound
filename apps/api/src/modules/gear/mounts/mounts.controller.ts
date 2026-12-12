import { Controller, Get } from '@nestjs/common';

import { PrivateApi } from '#/core/http/private-api.decorator';
import { GEAR_UNAVAILABLE } from '#/modules/gear/common/gear-write';

import { MountsService } from './mounts.service';

// The app has no global "/api" prefix: Better Auth mounts "/api/auth" itself.
// Better Auth's global guard requires a session here. Read only: administrators
// change mounts through /api/admin/mounts.
@Controller('api/mounts')
@PrivateApi(GEAR_UNAVAILABLE)
export class MountsController {
  constructor(private readonly mounts: MountsService) {}

  @Get()
  list() {
    return this.mounts.list();
  }
}
