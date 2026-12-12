import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { KorelasiController } from './korelasi.controller.js';
import { KorelasiService } from './korelasi.service.js';

@Module({
  imports: [HttpModule],
  controllers: [KorelasiController],
  providers: [KorelasiService],
})
export class KorelasiModule {}
