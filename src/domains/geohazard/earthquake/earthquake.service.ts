import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../magma/http/magma-http.service.js';
import { EARTHQUAKE_ENDPOINTS as EP, EARTHQUAKE_TTL as TTL } from './earthquake.endpoints.js';
import { EarthquakeStudy, NearbyEarthquake } from './earthquake.types.js';
import { toNearbyEarthquakes } from './earthquake.nearby.js';
import { LinksMetaPage, NearbyCriteria, Wrapped } from '../common/geohazard.types.js';
import { Page1QueryDto, DateRangeSearchQueryDto } from '../common/geohazard.dto.js';
import { assertValidDateRange } from '../common/date-range.util.js';

@Injectable()
export class EarthquakeService {
  constructor(private readonly magma: MagmaHttpService) {}

  list(q: Page1QueryDto) {
    return this.magma.get<LinksMetaPage<EarthquakeStudy>>(EP.list, {
      query: { page: q.page ?? 1 },
      ttlMs: TTL.list,
    });
  }

  latest() {
    return this.magma.get<Wrapped<EarthquakeStudy>>(EP.latest, { ttlMs: TTL.latest });
  }

  byId(id: string) {
    return this.magma.get<Wrapped<EarthquakeStudy>>(EP.byId(id), { ttlMs: TTL.detail });
  }

  /** Tanggal dalam WIB, inklusif. `search` = wilayah/area terdampak. */
  filter(q: DateRangeSearchQueryDto) {
    assertValidDateRange(q.start_date, q.end_date);
    return this.magma.get<LinksMetaPage<EarthquakeStudy>>(EP.filter, {
      query: { start_date: q.start_date, end_date: q.end_date, search: q.search, page: q.page ?? 1 },
      ttlMs: TTL.filter,
    });
  }

  /**
   * Gempa terkini di sekitar pengguna. Sumber: `latest` + halaman 1 `list`
   * (keduanya ber-cache >= 3 dtk). Nilai dari MAGMA diteruskan apa adanya.
   */
  async nearbyEvents(c: NearbyCriteria): Promise<NearbyEarthquake[]> {
    const [latest, list] = await Promise.allSettled([this.latest(), this.list({ page: 1 })]);
    if (latest.status === 'rejected' && list.status === 'rejected') throw list.reason;

    const byId = new Map<string, EarthquakeStudy>();
    if (list.status === 'fulfilled') for (const e of list.value.data ?? []) byId.set(e.id, e);
    if (latest.status === 'fulfilled' && latest.value.data) byId.set(latest.value.data.id, latest.value.data);
    return toNearbyEarthquakes([...byId.values()], c);
  }
}
