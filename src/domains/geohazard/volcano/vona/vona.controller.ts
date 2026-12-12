import { Controller, Get, Param, Query } from '@nestjs/common';
import { VonaService } from './vona.service.js';
import { Page1QueryDto, VolcanoFilterQueryDto, VonaUuidParamDto } from '../common/volcano.dto.js';

/** VONA (Volcano Observatory Notice for Aviation). Rute statis di atas `:uuid`. */
@Controller('geohazard/volcano/vona')
export class VonaController {
  constructor(private readonly service: VonaService) {}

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

  @Get(':uuid')
  byUuid(@Param() p: VonaUuidParamDto) {
    return this.service.byUuid(p.uuid);
  }
}
