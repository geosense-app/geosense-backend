import { Module } from '@nestjs/common';
import { MagmaModule } from '../../magma/magma.module.js';
import { FeedController } from './feed/feed.controller.js';
import { FeedService } from './feed/feed.service.js';
import { CapVonaController } from './vona/vona.controller.js';
import { CapVonaService } from './vona/vona.service.js';
import { CapVenController } from './ven/ven.controller.js';
import { CapVenService } from './ven/ven.service.js';

@Module({
  imports: [MagmaModule],
  controllers: [FeedController, CapVonaController, CapVenController],
  providers: [FeedService, CapVonaService, CapVenService],
})
export class CapModule {}
