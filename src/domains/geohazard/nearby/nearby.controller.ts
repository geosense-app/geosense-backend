import { Controller, Get, Query } from '@nestjs/common';
import { NearbyService } from './nearby.service.js';
import { NearbyQueryDto } from './nearby.dto.js';

/** Satu panggilan untuk aplikasi mobile: gempa, gerakan tanah, dan gunung api di sekitar lat/lng. */
@Controller('geohazard/nearby')
export class NearbyController {
  constructor(private readonly service: NearbyService) {}

  /** GET /geohazard/nearby?lat=-6.2&lng=106.8 */
  @Get()
  nearby(@Query() q: NearbyQueryDto) {
    return this.service.nearby(q);
  }
}
