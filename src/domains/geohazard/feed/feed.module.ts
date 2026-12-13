import { Module } from '@nestjs/common';
import { EarthquakeModule } from '../earthquake/earthquake.module.js';
import { GroundMovementModule } from '../ground-movement/ground-movement.module.js';
import { VolcanoModule } from '../volcano/volcano.module.js';
import { FeedController } from './feed.controller.js';
import { FeedService } from './feed.service.js';

@Module({
  imports: [EarthquakeModule, GroundMovementModule, VolcanoModule],
  controllers: [FeedController],
  providers: [FeedService],
})
export class FeedModule {}
