import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const configService = app.get(ConfigService);

  const prefix = configService.get<string>('app.prefix') ?? 'api';
  const version = configService.get<string>('app.version') ?? 'v1';
  const appName =
    configService.get<string>('app.name') ?? 'RoarInsightCorp API';
  const port = configService.get<number>('app.port') || 3000;
  const frontendUrl = configService.getOrThrow<string>('app.frontendUrl');
  const frontendOrigin = new URL(frontendUrl).origin;
  const allowedOrigins = new Set([
    frontendOrigin,
    'https://roarinsightcorp.com',
    'https://www.roarinsightcorp.com',
    'https://roarinsightcorp.vercel.app',
  ]);

  if (configService.get<string>('app.environment') !== 'production') {
    for (const hostname of ['localhost', '127.0.0.1']) {
      for (const frontendPort of [3000, 3001, 3002, 3010]) {
        allowedOrigins.add(`http://${hostname}:${frontendPort}`);
      }
    }
  }

  app.enableCors({
    origin: [...allowedOrigins],
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.setGlobalPrefix(`${prefix}/${version}`, {
    exclude: ['/'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle(appName)
    .setDescription(
      'RoarInsightCorp Unified Business Backend: Identity/RBAC, Solutions & Feature Pricing Catalogue, Custom Configurator & Quotes, Inquiries, CMS/Portfolio, Commerce & Payments (Paystack, Flutterwave, OPay, PayPal, Manual), Future Tech Academy LMS, and Operations.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  await app.listen(port);
}
void bootstrap();
