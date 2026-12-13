import { Module } from '@nestjs/common';
import { GroundMovementController } from './ground-movement.controller.js';
import { GroundMovementService } from './ground-movement.service.js';

@Module({ controllers: [GroundMovementController], providers: [GroundMovementService],
  exports: [GroundMovementService],
})
export class GroundMovementModule {}
