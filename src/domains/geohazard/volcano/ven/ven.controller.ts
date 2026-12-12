import { Controller, Get, Param, Query } from '@nestjs/common';
import { VenService } from './ven.service.js';
import { Page1QueryDto, UuidParamDto, VolcanoFilterQueryDto } from '../common/volcano.dto.js';

/** VEN (Volcano Eruption Notice). Rute statis (`latest`, `filter`) di atas `:id`. */
@Controller('geohazard/volcano/ven')
export class VenController {
  constructor(private readonly service: VenService) {}

  @Get()
  list(@Query() q: Page1QueryDto) {
    return this.service.list(q);
  }

  @Get('latest')
  latest() {
    return this.service.latest();
  }

  @Get('filter')
  filter(@Query() q: VolcanoFilterQueryDto) {
    return this.service.filter(q);
  }

  @Get(':id')
  byId(@Param() p: UuidParamDto) {
    return this.service.byId(p.id);
  }
}
