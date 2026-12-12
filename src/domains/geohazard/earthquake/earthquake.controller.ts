import { Controller, Get, Param, Query } from '@nestjs/common';
import { EarthquakeService } from './earthquake.service.js';
import { DateRangeSearchQueryDto, Page1QueryDto, UuidParamDto } from '../common/geohazard.dto.js';

/** Kajian gempa bumi & potensi tsunami. Rute statis di atas `:id`. */
@Controller('geohazard/earthquake')
export class EarthquakeController {
  constructor(private readonly service: EarthquakeService) {}

  @Get()
  list(@Query() q: Page1QueryDto) {
    return this.service.list(q);
  }

  @Get('latest')
  latest() {
    return this.service.latest();
  }

  @Get('filter')
  filter(@Query() q: DateRangeSearchQueryDto) {
    return this.service.filter(q);
  }

  @Get(':id')
  byId(@Param() p: UuidParamDto) {
    return this.service.byId(p.id);
  }
}
