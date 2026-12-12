import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const configuredOrigin = config.get<string>('CORS_ORIGIN');
  const corsOrigins = configuredOrigin
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const corsOrigin =
    corsOrigins?.length === 1
      ? corsOrigins[0]
      : corsOrigins?.length
        ? corsOrigins
        : '*';

  app.enableShutdownHooks();
  app.enableCors({
    origin: corsOrigin,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  const port = Number(config.get<string>('PORT', '3000'));
  await app.listen(port, '0.0.0.0');
}

void bootstrap();