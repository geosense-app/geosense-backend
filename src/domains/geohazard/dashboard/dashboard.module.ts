import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';
import { StatusController } from './status/status.controller.js';
import { StatusService } from './status/status.service.js';

@Module({
  controllers: [DashboardController, StatusController],
  providers: [DashboardService, StatusService],
})
export class DashboardModule {}
