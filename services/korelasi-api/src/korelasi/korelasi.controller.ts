import { Controller, Get, Query } from '@nestjs/common';
import { KorelasiQueryDto } from './dto/korelasi-query.dto';
import { KorelasiService } from './korelasi.service';

@Controller('korelasi')
export class KorelasiController {
  constructor(private readonly korelasiService: KorelasiService) {}

  @Get()
  getKorelasi(@Query() query: KorelasiQueryDto) {
    return this.korelasiService.getKorelasi(query);
  }
}
