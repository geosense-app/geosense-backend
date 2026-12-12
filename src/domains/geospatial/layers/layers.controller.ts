import { Controller, Get } from '@nestjs/common';
import { LayersService } from './layers.service.js';

@Controller('geospatial/map-layer/layers')
export class LayersController {
  constructor(private readonly service: LayersService) {}

  @Get()
  list() {
    return this.service.list();
  }
}
