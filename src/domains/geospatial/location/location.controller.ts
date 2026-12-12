import { Controller, Get, Query } from '@nestjs/common';
import { LocationService } from './location.service.js';
import { MyLocationQueryDto } from './location.dto.js';

@Controller('geospatial/location')
export class LocationController {
  constructor(private readonly service: LocationService) {}

  /** GET /geospatial/location/my-location?lat=-7.542&lng=110.446 */
  @Get('my-location')
  myLocation(@Query() q: MyLocationQueryDto) {
    return this.service.myLocation(q);
  }
}
