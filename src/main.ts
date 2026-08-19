import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as express from 'express';
import * as path from 'path';
import { AppModule } from './app.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  // Enable CORS
  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Serve static assets from uploads directory
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // Global Prefix
  app.setGlobalPrefix('api/v1');

  // Global Interceptor & Filter
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global DTO Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // OpenAPI Swagger Setup
  const config = new DocumentBuilder()
    .setTitle('FluidLogix Backend REST API')
    .setDescription(
      'Industry-standard production backend for FluidLogix platform supporting Authentication, User Management, Fleet Registry, Load Logs, Invoicing, Bank Accounts, Capabilities Matrix, and Dashboard Analytics.',
    )
    .setVersion('1.0')
    .addTag('Auth', 'Authentication & Profile Endpoints')
    .addTag('Users', 'User Management & Category Roster')
    .addTag('Banks', 'Owner Bank Accounts & Payout Escrow')
    .addTag('Fleet', 'Tanker Vehicles & Spec Management')
    .addTag('Billing', 'Monthly Freight Invoicing & Payments')
    .addTag('Load Logs', 'Dispatches, Hazmat TREM & Weighbridge')
    .addTag('Capabilities', 'RBAC & Permission Matrix')
    .addTag('Dashboard', 'KPI Metrics & Financial Analytics')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port);

  logger.log(`==========================================================`);
  logger.log(`🚀 FluidLogix NestJS Backend successfully started!`);
  logger.log(`📡 API Base URL: http://localhost:${port}/api/v1`);
  logger.log(`📚 Swagger Docs: http://localhost:${port}/api/docs`);
  logger.log(`==========================================================`);
}

bootstrap();
