import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { configuration, validateEnv } from './config/configuration.js';
import { HealthController } from './health.controller.js';
import { MagmaModule } from './magma/magma.module.js';
import { GeohazardModule } from './domains/geohazard/geohazard.module.js';
import { GeospatialModule } from './domains/geospatial/geospatial.module.js';
import { CapModule } from './domains/cap/cap.module.js';
import { KorelasiModule } from './domains/korelasi/korelasi.module.js';
import { PanduanModule } from './domains/panduan/panduan.module.js';
import { KeluargaModule } from './domains/keluarga/keluarga.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateEnv,
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const ttlSeconds = Number(config.get<string>('CACHE_TTL_SECONDS', '120'));
        if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
          throw new Error('CACHE_TTL_SECONDS must be a positive integer.');
        }
        return {
          ttl: ttlSeconds * 1_000,
          max: 100,
        };
      },
    }),
    MagmaModule,
    GeohazardModule,
    GeospatialModule,
    CapModule,
    KorelasiModule,
    PanduanModule,
    KeluargaModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
