import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../../magma/http/magma-http.service.js';
import { VOLCANO_ENDPOINTS as EP, VOLCANO_TTL as TTL } from '../volcano.endpoints.js';
import { OffsetPage, VisualCamera, Wrapped } from '../volcano.types.js';
import { ZeroBasedListQueryDto } from '../common/volcano.dto.js';

@Injectable()
export class VisualService {
  constructor(private readonly magma: MagmaHttpService) {}

  /** Page mulai dari 0 (bukan 1). Default MAGMA: page=0, size=10. */
  list(q: ZeroBasedListQueryDto) {
    return this.magma.get<Wrapped<OffsetPage<VisualCamera>>>(EP.visual.list, {
      query: {
        volcano_code: q.volcano_code,
        search: q.search,
        page: q.page ?? 0,
        size: q.size ?? 10,
      },
      ttlMs: TTL.visual,
    });
  }

  detail(id: string) {
    return this.magma.get<Wrapped<VisualCamera>>(EP.visual.detail(id), { ttlMs: TTL.visual });
  }
}
