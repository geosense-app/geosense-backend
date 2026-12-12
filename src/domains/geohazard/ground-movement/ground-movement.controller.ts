import { Controller, Get, Param, Query } from '@nestjs/common';
import { GroundMovementService } from './ground-movement.service.js';
import { GroundMovementFilterQueryDto } from './ground-movement.dto.js';
import { Page1QueryDto, UuidParamDto } from '../common/geohazard.dto.js';

/** Gerakan tanah (longsor) & tanggapan PVMBG. Rute statis di atas `:id`. */
@Controller('geohazard/ground-movement')
export class GroundMovementController {
  constructor(private readonly service: GroundMovementService) {}

  @Get()
  list(@Query() q: Page1QueryDto) {
    return this.service.list(q);
  }

  @Get('latest')
  latest() {
    return this.service.latest();
  }

  @Get('filter')
  filter(@Query() q: GroundMovementFilterQueryDto) {
    return this.service.filter(q);
  }

  @Get(':id')
  byId(@Param() p: UuidParamDto) {
    return this.service.byId(p.id);
  }
}
