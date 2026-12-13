import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { logger } from './shared/middleware/logger.middleware';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import type { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // DHA's SHR callback (POST /callback/shr/bundles) may arrive as FHIR JSON,
  // which Express's default parser ignores (the body would arrive empty).
  // This REPLACES Nest's default JSON parser, so it must keep
  // application/json too. The 5mb limit (default 100kb) also covers
  // FHIR bundles forwarded through POST /shr/bundles.
  app.useBodyParser('json', {
    type: ['application/json', 'application/fhir+json'],
    limit: '5mb',
  });
  const port = 3000;
  // TODO(temp): allow local O3 SPA to call this instance cross-origin — remove before deploy
  app.enableCors({
    origin: true,
    credentials: true,
  });
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
    }),
  );
  app.use(logger);
  const config = new DocumentBuilder()
    .setTitle('HIE Safaricom Integration')
    .setDescription('Health Information Exchange')
    .setVersion('1.0')
    .addTag('hie')
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory);
  await app.listen(port);
  Logger.log(`🚀 Application is running on: http://localhost:${port}`);
}
bootstrap();
