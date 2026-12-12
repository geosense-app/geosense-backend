import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { KorelasiController } from './korelasi.controller.js';
import { KorelasiService } from './korelasi.service.js';

@Module({
  imports: [HttpModule, ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
  controllers: [KorelasiController],
  providers: [KorelasiService],
})
export class KorelasiModule {}
