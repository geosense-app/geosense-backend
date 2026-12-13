import { Module } from '@nestjs/common';
import { EarthquakeModule } from '../earthquake/earthquake.module.js';
import { GroundMovementModule } from '../ground-movement/ground-movement.module.js';
import { VolcanoModule } from '../volcano/volcano.module.js';
import { NearbyController } from './nearby.controller.js';
import { NearbyService } from './nearby.service.js';

@Module({
  imports: [EarthquakeModule, GroundMovementModule, VolcanoModule],
  controllers: [NearbyController],
  providers: [NearbyService],
})
export class NearbyModule {}
