// Exposes bounded assembly-point searches under the versioned API prefix.
import { Controller, Get, Query } from '@nestjs/common';
import { TitikKumpulQueryDto } from './dto/titik-kumpul-query.dto';
import { PanduanService } from './panduan.service';

@Controller('panduan')
export class PanduanController {
  constructor(private readonly panduanService: PanduanService) {}

  @Get('titik-kumpul')
  getTitikKumpul(@Query() query: TitikKumpulQueryDto) {
    return this.panduanService.getTitikKumpul(query);
  }
}
