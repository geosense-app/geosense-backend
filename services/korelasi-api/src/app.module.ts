import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ConfigService } from '@nestjs/config';
import { KorelasiModule } from './korelasi/korelasi.module';
import { HealthController } from './health.controller';
import { PanduanModule } from './panduan/panduan.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.registerAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const ttlSeconds = Number(
          config.get<string>('CACHE_TTL_SECONDS', '120'),
        );
        if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
          throw new Error('CACHE_TTL_SECONDS must be a positive integer.');
        }
        return {
          ttl: ttlSeconds * 1_000,
          max: 100,
        };
      },
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
    KorelasiModule,
    PanduanModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
