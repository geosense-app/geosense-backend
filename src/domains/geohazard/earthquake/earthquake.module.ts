import { Module } from '@nestjs/common';
import { EarthquakeController } from './earthquake.controller.js';
import { EarthquakeService } from './earthquake.service.js';

@Module({ controllers: [EarthquakeController], providers: [EarthquakeService],
  exports: [EarthquakeService],
})
export class EarthquakeModule {}
