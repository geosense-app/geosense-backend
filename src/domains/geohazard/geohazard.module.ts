import { Module } from '@nestjs/common';
import { VolcanoModule } from './volcano/volcano.module.js';
// Gabungkan dengan import modul Anda yang sudah ada:
// AreaModule, DashboardModule, EarthquakeModule, GroundMovementModule

@Module({
  imports: [VolcanoModule /*, AreaModule, DashboardModule, EarthquakeModule, GroundMovementModule */],
})
export class GeohazardModule {}
