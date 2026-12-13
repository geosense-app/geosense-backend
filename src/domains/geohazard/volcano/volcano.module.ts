import { Module } from '@nestjs/common';
import { VarController } from './var/var.controller.js';
import { VarService } from './var/var.service.js';
import { VenController } from './ven/ven.controller.js';
import { VenService } from './ven/ven.service.js';
import { VonaController } from './vona/vona.controller.js';
import { VonaService } from './vona/vona.service.js';
import { VisualController } from './visual/visual.controller.js';
import { VisualService } from './visual/visual.service.js';
import { HelicorderController } from './seismik/helicorder.controller.js';
import { HelicorderService } from './seismik/helicorder.service.js';

// MagmaHttpService disediakan oleh MagmaModule (@Global).
@Module({
  controllers: [
    VarController,
    VenController,
    VonaController,
    VisualController,
    HelicorderController,
  ],
  providers: [VarService, VenService, VonaService, VisualService, HelicorderService],
  exports: [VarService, VenService],
})
export class VolcanoModule {}
