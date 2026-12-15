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
  app.enableCors({
    // The public support widget is embedded on tenant domains. API auth is
    // bearer-token based (no cookies), and widget requests additionally check
    // each workspace's domain allowlist in SupportService.
    origin: true,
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
