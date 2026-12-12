import {
  Controller,
  Get,
  Param,
  Query,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ApiExceptionFilter } from '../../common/api-exception.filter.js';
import { TitikKumpulQueryDto } from './dto/titik-kumpul-query.dto.js';
import { PanduanGuideQueryDto } from './dto/panduan-guide.dto.js';
import { PanduanService } from './panduan.service.js';
import type { PanduanJenis } from './dto/panduan-guide.dto.js';

@Controller(['panduan', 'api/v1/panduan'])
@UseGuards(ThrottlerGuard)
@UseFilters(ApiExceptionFilter)
export class PanduanController {
  constructor(private readonly panduanService: PanduanService) {}

  @Get('titik-kumpul')
  getTitikKumpul(@Query() query: TitikKumpulQueryDto) {
    return this.panduanService.getTitikKumpul(query);
  }

  @Get('guide')
  getPanduanGuide(@Query() query: PanduanGuideQueryDto) {
    return this.panduanService.getPanduanGuide(query.jenis);
  }

  @Get('guide/:jenis')
  getPanduanGuideByJenis(
    @Param('jenis') jenis: PanduanJenis,
  ) {
    return this.panduanService.getPanduanGuideByJenis(jenis);
  }
}
