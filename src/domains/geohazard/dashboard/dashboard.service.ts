import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../magma/http/magma-http.service.js';
import { DASHBOARD_ENDPOINTS as EP, DASHBOARD_TTL as TTL } from './dashboard.endpoints.js';
import { ActivityLevelSummary, DashboardStatistics, RekomendasiTeknis } from './dashboard.types.js';
import { StatisticsQueryDto } from './dashboard.dto.js';

@Injectable()
export class DashboardService {
  constructor(private readonly magma: MagmaHttpService) {}

  /** Jumlah gunung api per tingkat aktivitas (selalu 4 entri). */
  volcanoActivity() {
    return this.magma.get<ActivityLevelSummary>(EP.gunungApi, { ttlMs: TTL.summary });
  }

  /** Rekomendasi teknis terbaru di 3 domain (objek polos, tanpa success/data). */
  technicalRecommendations() {
    return this.magma.get<RekomendasiTeknis>(EP.rektek, { ttlMs: TTL.summary });
  }

  /** Jumlah laporan VAR/VEN/VONA dalam N hari terakhir. */
  statistics(q: StatisticsQueryDto) {
    return this.magma.get<DashboardStatistics>(EP.statistics, {
      query: { period: q.period ?? 1 },
      ttlMs: TTL.statistics,
    });
  }
}
