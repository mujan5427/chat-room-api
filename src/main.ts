import 'reflect-metadata';
import { resolve } from 'node:path';
import { NestFactory, Reflector } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ZodSerializerInterceptor, ZodValidationPipe, patchNestJsSwagger } from 'nestjs-zod';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { createCorsOptions, getClientOrigins } from './common/origins';

async function bootstrap() {
  patchNestJsSwagger();
  const app = await NestFactory.create(AppModule);
  const origins = getClientOrigins();

  app.enableCors(createCorsOptions(origins));
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ZodSerializerInterceptor(app.get(Reflector)));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('chat-room-api')
    .setDescription('REST API for chat-room clients')
    .setVersion('1.0.0')
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swaggerConfig));
  app.use('/asyncapi', (await import('express')).static(resolve(process.cwd(), 'public/asyncapi')));

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
