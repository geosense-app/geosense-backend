import { Module } from '@nestjs/common';
import { MagmaModule } from '../../magma/magma.module.js';
import { LocationController } from './location/location.controller.js';
import { LocationService } from './location/location.service.js';
import { WmsController } from './wms/wms.controller.js';
import { WmsService } from './wms/wms.service.js';
import { LayersController } from './layers/layers.controller.js';
import { LayersService } from './layers/layers.service.js';

@Module({
  imports: [MagmaModule],
  controllers: [LocationController, WmsController, LayersController],
  providers: [LocationService, WmsService, LayersService],
  exports: [LocationService],
})
export class GeospatialModule {}
