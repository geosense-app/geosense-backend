import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { configuration, validateEnv } from './config/configuration.js';
import { MagmaModule } from './magma/magma.module.js';
import { GeohazardModule } from './domains/geohazard/geohazard.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateEnv,
    }),
    MagmaModule,
    GeohazardModule
  ],
})
export class AppModule {}
