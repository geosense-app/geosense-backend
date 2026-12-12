import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { KorelasiController } from './korelasi.controller';
import { KorelasiService } from './korelasi.service';

@Module({
  imports: [HttpModule],
  controllers: [KorelasiController],
  providers: [KorelasiService],
})
export class KorelasiModule {}
