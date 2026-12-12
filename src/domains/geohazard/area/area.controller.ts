import { Controller, Get, Param } from '@nestjs/common';
import { AreaService } from './area.service.js';
import { CityIdParamDto, ProvinceIdParamDto } from './area.dto.js';

/** Wilayah administratif; ID dipakai sebagai province_id / city_id pada filter Gerakan Tanah. */
@Controller('geohazard/area')
export class AreaController {
  constructor(private readonly service: AreaService) {}

  @Get('provinces')
  provinces() {
    return this.service.provinces();
  }

  @Get('provinces/:provinceId/cities')
  cities(@Param() p: ProvinceIdParamDto) {
    return this.service.cities(p.provinceId);
  }

  @Get('cities/:cityId/districts')
  districts(@Param() p: CityIdParamDto) {
    return this.service.districts(p.cityId);
  }
}
