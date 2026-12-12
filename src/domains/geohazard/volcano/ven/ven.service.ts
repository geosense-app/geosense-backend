import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../../magma/http/magma-http.service.js';
import { VOLCANO_ENDPOINTS as EP, VOLCANO_TTL as TTL } from '../volcano.endpoints.js';
import { LinksMetaPage, VenEvent, Wrapped } from '../volcano.types.js';
import { assertDateRange } from '../common/date-range.util.js';
import { Page1QueryDto, VolcanoFilterQueryDto } from '../common/volcano.dto.js';

@Injectable()
export class VenService {
  constructor(private readonly magma: MagmaHttpService) {}

  list(q: Page1QueryDto) {
    return this.magma.get<LinksMetaPage<VenEvent>>(EP.ven.list, {
      query: { page: q.page ?? 1 },
      ttlMs: TTL.event,
    });
  }

  latest() {
    return this.magma.get<Wrapped<VenEvent>>(EP.ven.latest, { ttlMs: TTL.event });
  }

  byId(id: string) {
    return this.magma.get<Wrapped<VenEvent>>(EP.ven.byId(id), { ttlMs: TTL.eventDetail });
  }

  filter(q: VolcanoFilterQueryDto) {
    assertDateRange(q.start_date, q.end_date);
    return this.magma.get<LinksMetaPage<VenEvent>>(EP.ven.filter, {
      query: { code: q.code, start_date: q.start_date, end_date: q.end_date, page: q.page ?? 1 },
      ttlMs: TTL.filter,
    });
  }
}
