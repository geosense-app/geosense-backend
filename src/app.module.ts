import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { configuration, validateEnv } from './config/configuration.js';
import { MagmaModule } from './magma/magma.module.js';
import { GeohazardModule } from './domains/geohazard/geohazard.module.js';
import { GeospatialModule } from './domains/geospatial/geospatial.module.js';
import { CapModule } from './domains/cap/cap.module.js';
import { KorelasiModule } from './domains/korelasi/korelasi.module.js';
import { PanduanModule } from './domains/panduan/panduan.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateEnv,
    }),
    MagmaModule,
    GeohazardModule,
    GeospatialModule,
    CapModule,
    KorelasiModule,
    PanduanModule,
  ],
})
export class AppModule {}
