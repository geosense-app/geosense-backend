import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { PanduanController } from './panduan.controller.js';
import { PanduanService } from './panduan.service.js';

@Module({
  imports: [HttpModule, ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
  controllers: [PanduanController],
  providers: [PanduanService],
})
export class PanduanModule {}
