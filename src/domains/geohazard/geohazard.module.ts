import { Module } from '@nestjs/common';
import { AreaModule } from './area/area.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { EarthquakeModule } from './earthquake/earthquake.module.js';
import { FeedModule } from './feed/feed.module.js';
import { GroundMovementModule } from './ground-movement/ground-movement.module.js';
import { NearbyModule } from './nearby/nearby.module.js';
import { VolcanoModule } from './volcano/volcano.module.js';

@Module({
  imports: [
    AreaModule,
    DashboardModule,
    EarthquakeModule,
    FeedModule,
    GroundMovementModule,
    NearbyModule,
    VolcanoModule,
  ],
})
export class GeohazardModule {}
