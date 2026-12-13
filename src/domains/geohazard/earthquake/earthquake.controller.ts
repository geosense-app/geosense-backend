import { Controller, Get, Param, Query } from '@nestjs/common';
import { EarthquakeService } from './earthquake.service.js';
import { NearbyQueryDto } from './earthquake.dto.js';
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

  /** GET /geohazard/earthquake/nearby?lat=-6.2&lng=106.8 — dipanggil aplikasi mobile. */
  @Get('nearby')
  nearby(@Query() q: NearbyQueryDto) {
    return this.service.nearby(q);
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
