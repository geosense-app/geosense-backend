import { Controller, Get, Param, Query } from '@nestjs/common';
import { StatusService } from './status.service.js';
import { PressReleaseQueryDto, PressReleaseRouteParamDto } from '../dashboard.dto.js';

/** Status dan Informasi: laporan khusus, referensi gunung api, highlights lintas-domain. */
@Controller('geohazard/status')
export class StatusController {
  constructor(private readonly service: StatusService) {}

  @Get('press-release')
  pressReleases(@Query() q: PressReleaseQueryDto) {
    return this.service.pressReleases(q);
  }

  @Get('press-release/:route')
  pressReleaseDetail(@Param() p: PressReleaseRouteParamDto) {
    return this.service.pressReleaseDetail(p.route);
  }

  @Get('volcano-list')
  volcanoList() {
    return this.service.volcanoList();
  }

  @Get('volcano-list/status')
  volcanoActivityLevels() {
    return this.service.volcanoActivityLevels();
  }

  @Get('volcano-list/status-date')
  volcanoActivityLevelsWithDate() {
    return this.service.volcanoActivityLevelsWithDate();
  }

  @Get('highlights')
  highlights() {
    return this.service.highlights();
  }
}
