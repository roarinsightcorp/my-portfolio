import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('RoarInsightCorp Backend (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1', { exclude: ['/'] });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET / returns database health status', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);
    expect(res.body).toEqual({
      service: 'roarinsight-backend',
      status: 'ok',
      database: 'connected',
    });
  });

  it('GET /api/v1/content/company returns RoarInsightCorp profile', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/content/company')
      .expect(200);
    expect(res.body.brandName).toBe('RoarInsightCorp');
  });

  it('GET /api/v1/catalog/solutions returns all 10 seeded solutions', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/catalog/solutions')
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(10);
  });

  it('GET /api/v1/catalog/features returns all 12 seeded categories', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/catalog/features')
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(12);
  });

  it('GET /api/v1/learning/courses returns published academy courses', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/learning/courses')
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/v1/users requires authentication', async () => {
    await request(app.getHttpServer()).get('/api/v1/users').expect(401);
  });
});
