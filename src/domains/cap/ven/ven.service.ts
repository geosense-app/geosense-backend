import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../magma/http/magma-http.service.js';
import { CAP_ENDPOINTS as EP, CAP_TTL as TTL } from '../cap.endpoints.js';
import type { CapXml } from '../cap.types.js';

@Injectable()
export class CapVenService {
  constructor(private readonly magma: MagmaHttpService) {}

  /** Satu kejadian letusan (VEN) per UUID, format CAP v1.2. */
  byUuid(uuid: string) {
    return this.magma.get<CapXml>(EP.ven.byUuid(uuid), {
      auth: false,
      responseType: 'text',
      ttlMs: TTL.detail,
    });
  }
}
