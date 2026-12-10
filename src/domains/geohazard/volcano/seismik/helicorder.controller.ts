import { Controller, Get, Param, Query } from '@nestjs/common';
import { HelicorderService } from './helicorder.service.js';
import { ScnlParamDto, ZeroBasedListQueryDto } from '../common/volcano.dto.js';

/** Seismik: helicorder (drum seismograf). */
@Controller('geohazard/volcano/helicorder')
export class HelicorderController {
  constructor(private readonly service: HelicorderService) {}

  @Get()
  list(@Query() q: ZeroBasedListQueryDto) {
    return this.service.list(q);
  }

  @Get(':scnl/detail')
  detail(@Param() p: ScnlParamDto) {
    return this.service.detail(p.scnl);
  }
}
