import { Global, Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { MagmaAuthService } from './auth/magma-auth.service.js';
import { MagmaAuthController } from './auth/magma-auth.controller.js';
import { MagmaCacheService } from './http/magma-cache.service.js';
import { MagmaHttpService } from './http/magma-http.service.js';
import { MagmaProxyController } from './proxy/magma-proxy.controller.js';

@Global()
@Module({
  imports: [
    HttpModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        baseURL: config.getOrThrow<string>('magma.baseUrl'),
        timeout: config.getOrThrow<number>('magma.timeoutMs'),
        headers: { Accept: 'application/json' },
      }),
    }),
  ],
  controllers: [MagmaAuthController, MagmaProxyController],
  providers: [MagmaAuthService, MagmaCacheService, MagmaHttpService],
  exports: [MagmaHttpService, MagmaAuthService],
})
export class MagmaModule {}
