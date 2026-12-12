import { ConfigService } from '@nestjs/config';
import { RequestMethod, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ApiExceptionFilter } from './api-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const nodeEnv = config.get<string>('NODE_ENV', 'development');
  const configuredOrigin = config.get<string>('CORS_ORIGIN');
  const corsOrigins = configuredOrigin
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (!corsOrigins?.length && nodeEnv !== 'development') {
    throw new Error('CORS_ORIGIN must be configured outside development.');
  }
  if (corsOrigins?.includes('*') && nodeEnv !== 'development') {
    throw new Error('Wildcard CORS_ORIGIN is only allowed in development.');
  }
  const corsOrigin =
    corsOrigins?.length === 1
      ? corsOrigins[0]
      : corsOrigins?.length
        ? corsOrigins
        : '*';

  app.setGlobalPrefix('api/v1', {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  });
  app.enableCors({
    origin: corsOrigin,
    methods: ['GET', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());

  const port = Number(config.get<string>('PORT', '3000'));
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
