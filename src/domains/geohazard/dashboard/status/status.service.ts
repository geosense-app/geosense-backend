import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../../magma/http/magma-http.service.js';
import { DASHBOARD_TTL as TTL, STATUS_ENDPOINTS as EP } from '../dashboard.endpoints.js';
import {
  ActivityLevelSummary,
  ActivityLevelSummaryWithDate,
  Highlights,
  PressReleaseDetail,
  PressReleaseSummary,
  VolcanoRef,
} from '../dashboard.types.js';
import { LinksMetaPage, Wrapped } from '../../common/geohazard.types.js';
import { assertValidDateRange } from '../../common/date-range.util.js';
import { PressReleaseQueryDto } from '../dashboard.dto.js';

@Injectable()
export class StatusService {
  constructor(private readonly magma: MagmaHttpService) {}

  /** Metadata saja (tanpa HTML); isi lengkap lewat pressReleaseDetail. */
  pressReleases(q: PressReleaseQueryDto) {
    assertValidDateRange(q.start_date, q.end_date);
    return this.magma.get<LinksMetaPage<PressReleaseSummary>>(EP.pressRelease.list, {
      query: {
        search: q.search,
        page: q.page ?? 1,
        limit: q.limit,
        volcode: q.volcode,
        start_date: q.start_date,
        end_date: q.end_date,
      },
      ttlMs: TTL.pressRelease,
    });
  }

  pressReleaseDetail(route: string) {
    return this.magma.get<Wrapped<PressReleaseDetail>>(EP.pressRelease.byRoute(route), {
      ttlMs: TTL.pressReleaseDetail,
    });
  }

  /** Daftar gunung api aktif (array polos). */
  volcanoList() {
    return this.magma.get<VolcanoRef[]>(EP.volcanoList, { ttlMs: TTL.volcanoList });
  }

  volcanoActivityLevels() {
    return this.magma.get<ActivityLevelSummary>(EP.volcanoStatus, { ttlMs: TTL.volcanoStatus });
  }

  volcanoActivityLevelsWithDate() {
    return this.magma.get<ActivityLevelSummaryWithDate>(EP.volcanoStatusDate, {
      ttlMs: TTL.volcanoStatus,
    });
  }

  /** Item terbaru dari tiap domain dalam satu panggilan. */
  highlights() {
    return this.magma.get<Highlights>(EP.highlights, { ttlMs: TTL.highlights });
  }
}
