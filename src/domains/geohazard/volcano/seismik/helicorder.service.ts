import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../../magma/http/magma-http.service.js';
import { VOLCANO_ENDPOINTS as EP, VOLCANO_TTL as TTL } from '../volcano.endpoints.js';
import { Helicorder, OffsetPage, Wrapped } from '../volcano.types.js';
import { ZeroBasedListQueryDto } from '../common/volcano.dto.js';

@Injectable()
export class HelicorderService {
  constructor(private readonly magma: MagmaHttpService) {}

  /** Page mulai dari 0 (bukan 1). Default MAGMA: page=0, size=10. */
  list(q: ZeroBasedListQueryDto) {
    return this.magma.get<Wrapped<OffsetPage<Helicorder>>>(EP.helicorder.list, {
      query: {
        volcano_code: q.volcano_code,
        search: q.search,
        page: q.page ?? 0,
        size: q.size ?? 10,
      },
      ttlMs: TTL.helicorder,
    });
  }

  /** `preview.url` = gambar ukuran penuh yang dirender on-demand. */
  detail(scnl: string) {
    return this.magma.get<Wrapped<Helicorder>>(EP.helicorder.detail(scnl), {
      ttlMs: TTL.helicorder,
    });
  }
}
