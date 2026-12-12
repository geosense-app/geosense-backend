import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../magma/http/magma-http.service.js';
import { CAP_ENDPOINTS as EP, CAP_TTL as TTL } from '../cap.endpoints.js';
import type { CapXml } from '../cap.types.js';

@Injectable()
export class CapVonaService {
  constructor(private readonly magma: MagmaHttpService) {}

  /** VONA per Notice Number (immutable). Contoh: 2026SMR1417. */
  byNotice(noticeNumber: string) {
    return this.magma.get<CapXml>(EP.vona.byNotice(noticeNumber), {
      auth: false,
      responseType: 'text',
      ttlMs: TTL.detail,
    });
  }

  /** VONA terbaru satu gunung; param = Smithsonian ID. */
  latest(smithsonianId: string) {
    return this.magma.get<CapXml>(EP.vona.latest(smithsonianId), {
      auth: false,
      responseType: 'text',
      ttlMs: TTL.latest,
    });
  }
}
