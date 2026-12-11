import { Controller, Get, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service.js';
import { StatisticsQueryDto } from './dashboard.dto.js';

/** Geohazard Dashboard: agregasi siap pakai untuk halaman dashboard. */
@Controller('geohazard/dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get('gunung-api')
  volcanoActivity() {
    return this.service.volcanoActivity();
  }

  @Get('rektek')
  technicalRecommendations() {
    return this.service.technicalRecommendations();
  }

  @Get('statistics')
  statistics(@Query() q: StatisticsQueryDto) {
    return this.service.statistics(q);
  }
}
