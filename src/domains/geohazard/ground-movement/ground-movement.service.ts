import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../magma/http/magma-http.service.js';
import {
  GROUND_MOVEMENT_ENDPOINTS as EP,
  GROUND_MOVEMENT_TTL as TTL,
} from './ground-movement.endpoints.js';
import { GroundMovementDetail, GroundMovementSummary, NearbyGroundMovement } from './ground-movement.types.js';
import { toNearbyGroundMovements } from './ground-movement.nearby.js';
import { LinksMetaPage, NearbyCriteria, Wrapped } from '../common/geohazard.types.js';
import { Page1QueryDto } from '../common/geohazard.dto.js';
import { assertValidDateRange } from '../common/date-range.util.js';
import { GroundMovementFilterQueryDto } from './ground-movement.dto.js';

@Injectable()
export class GroundMovementService {
  constructor(private readonly magma: MagmaHttpService) {}

  list(q: Page1QueryDto) {
    return this.magma.get<LinksMetaPage<GroundMovementSummary>>(EP.list, {
      query: { page: q.page ?? 1 },
      ttlMs: TTL.list,
    });
  }

  latest() {
    return this.magma.get<Wrapped<GroundMovementDetail>>(EP.latest, { ttlMs: TTL.latest });
  }

  byId(id: string) {
    return this.magma.get<Wrapped<GroundMovementDetail>>(EP.byId(id), { ttlMs: TTL.detail });
  }

  /** Semua parameter opsional dan digabung dengan AND. */
  filter(q: GroundMovementFilterQueryDto) {
    assertValidDateRange(q.start_date, q.end_date);
    return this.magma.get<LinksMetaPage<GroundMovementSummary>>(EP.filter, {
      query: {
        start_date: q.start_date,
        end_date: q.end_date,
        search: q.search,
        province_id: q.province_id,
        city_id: q.city_id,
        page: q.page ?? 1,
      },
      ttlMs: TTL.filter,
    });
  }

  /**
   * Laporan gerakan tanah di sekitar pengguna, dari halaman 1 `list` (ber-cache).
   * `latest` tidak dipakai: bentuk detailnya tidak memuat koordinat.
   */
  async nearbyEvents(c: NearbyCriteria): Promise<NearbyGroundMovement[]> {
    const page = await this.list({ page: 1 });
    return toNearbyGroundMovements(page.data ?? [], c);
  }
}
