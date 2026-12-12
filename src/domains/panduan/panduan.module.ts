// Groups the Overpass-backed guide endpoint and its HTTP dependency.
import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { PanduanController } from './panduan.controller.js';
import { PanduanService } from './panduan.service.js';

@Module({
  imports: [HttpModule],
  controllers: [PanduanController],
  providers: [PanduanService],
})
export class PanduanModule {}
