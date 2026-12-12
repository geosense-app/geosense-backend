import { Controller, Get, Param, Query } from '@nestjs/common';
import { VarService } from './var.service.js';
import {
  CodeParamDto,
  Page1QueryDto,
  VarNoticeParamDto,
  VolcanoFilterQueryDto,
} from '../common/volcano.dto.js';

/** VAR (Volcano Activity Report). Rute statis `filter` harus di atas rute `:code`. */
@Controller('geohazard/volcano/var')
export class VarController {
  constructor(private readonly service: VarService) {}

  @Get()
  latestAll() {
    return this.service.latestAll();
  }

  @Get('filter')
  filter(@Query() q: VolcanoFilterQueryDto) {
    return this.service.filter(q);
  }

  @Get(':code')
  byCode(@Param() p: CodeParamDto, @Query() q: Page1QueryDto) {
    return this.service.byCode(p.code, q);
  }

  @Get(':code/:noticenumber')
  byNotice(@Param() p: VarNoticeParamDto) {
    return this.service.byNotice(p.code, p.noticenumber);
  }
}
