import { Module } from '@nestjs/common';
import { AreaModule } from './area/area.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { EarthquakeModule } from './earthquake/earthquake.module.js';
import { GroundMovementModule } from './ground-movement/ground-movement.module.js';
import { VolcanoModule } from './volcano/volcano.module.js';

@Module({
  imports: [
    AreaModule,
    DashboardModule,
    EarthquakeModule,
    GroundMovementModule,
    VolcanoModule,
  ],
})
export class GeohazardModule {}
