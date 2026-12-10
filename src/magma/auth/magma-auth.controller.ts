import { Controller, Get } from '@nestjs/common';
import { MagmaAuthService } from './magma-auth.service.js';

@Controller('magma/auth')
export class MagmaAuthController {
  constructor(private readonly auth: MagmaAuthService) {}

  /** Status sesi MAGMA. Tidak pernah mengembalikan token/secret. */
  @Get('status')
  status() {
    return this.auth.status();
  }
}
