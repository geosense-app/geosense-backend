import { Controller, Get, Query, UseFilters, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ApiExceptionFilter } from '../../common/api-exception.filter.js';
import { KorelasiQueryDto } from './dto/korelasi-query.dto.js';
import { KorelasiService } from './korelasi.service.js';

@Controller(['korelasi', 'api/v1/korelasi'])
@UseGuards(ThrottlerGuard)
@UseFilters(ApiExceptionFilter)
export class KorelasiController {
  constructor(private readonly korelasiService: KorelasiService) {}

  @Get()
  getKorelasi(@Query() query: KorelasiQueryDto) {
    return this.korelasiService.getKorelasi(query);
  }
}
