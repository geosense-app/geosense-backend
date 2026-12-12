import { Controller, Get, Param, Query } from '@nestjs/common';
import { VisualService } from './visual.service.js';
import { VisualIdParamDto, ZeroBasedListQueryDto } from '../common/volcano.dto.js';

/** Visual monitoring (CCTV / IRCAM / Thermal). */
@Controller('geohazard/volcano/visual')
export class VisualController {
  constructor(private readonly service: VisualService) {}

  @Get()
  list(@Query() q: ZeroBasedListQueryDto) {
    return this.service.list(q);
  }

  @Get(':id/detail')
  detail(@Param() p: VisualIdParamDto) {
    return this.service.detail(p.id);
  }
}
