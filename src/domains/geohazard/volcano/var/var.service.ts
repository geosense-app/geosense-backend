import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../../magma/http/magma-http.service.js';
import { VOLCANO_ENDPOINTS as EP, VOLCANO_TTL as TTL } from '../volcano.endpoints.js';
import { FlatPage, LinksMetaPage, NearbyVolcano, VarReport } from '../volcano.types.js';
import { NearbyCriteria } from '../../common/geohazard.types.js';
import { toNearbyVolcanoes } from '../common/volcano.nearby.js';
import { assertDateRange } from '../common/date-range.util.js';
import { Page1QueryDto, VolcanoFilterQueryDto } from '../common/volcano.dto.js';

@Injectable()
export class VarService {
  constructor(private readonly magma: MagmaHttpService) {}

  /** Laporan terbaru tiap gunung api (array polos, tanpa paginasi). */
  latestAll() {
    return this.magma.get<VarReport[]>(EP.var.list, { ttlMs: TTL.var });
  }

  byCode(code: string, q: Page1QueryDto) {
    return this.magma.get<LinksMetaPage<VarReport>>(EP.var.byCode(code), {
      query: { page: q.page ?? 1 },
      ttlMs: TTL.var,
    });
  }

  byNotice(code: string, noticenumber: string) {
    return this.magma.get<VarReport>(EP.var.byNotice(code, noticenumber), {
      ttlMs: TTL.varDetail,
    });
  }

  /** Paginasi datar (legacy), 15 laporan per halaman. */
  filter(q: VolcanoFilterQueryDto) {
    assertDateRange(q.start_date, q.end_date);
    return this.magma.get<FlatPage<VarReport>>(EP.var.filter, {
      query: { code: q.code, start_date: q.start_date, end_date: q.end_date, page: q.page ?? 1 },
      ttlMs: TTL.filter,
    });
  }

  /** Gunung api di sekitar pengguna dari laporan terbaru semua gunung (ber-cache 5 menit). */
  async nearbyEvents(c: NearbyCriteria): Promise<NearbyVolcano[]> {
    const all = await this.latestAll();
    return toNearbyVolcanoes(Array.isArray(all) ? all : [], c);
  }
}
