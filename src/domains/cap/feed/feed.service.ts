import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../magma/http/magma-http.service.js';
import { CAP_ENDPOINTS as EP, CAP_TTL as TTL } from '../cap.endpoints.js';
import type { CapXml } from '../cap.types.js';

@Injectable()
export class FeedService {
  constructor(private readonly magma: MagmaHttpService) {}

  /** Atom feed VONA + VEN terbaru; entry point untuk Notice Number / UUID. */
  feed(): Promise<CapXml> {
    return this.magma.get<CapXml>(EP.feed, {
      auth: false,
      responseType: 'text',
      accept: 'application/atom+xml, application/xml',
      ttlMs: TTL.feed,
    });
  }
}
