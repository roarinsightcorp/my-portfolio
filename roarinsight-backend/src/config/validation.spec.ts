import { validationSchema } from './validation';

const requiredEnvironment = {
  APP_NAME: 'RoarInsightCorp API',
  API_PREFIX: 'api',
  API_VERSION: 'v1',
  DATABASE_URL: 'postgresql://localhost:5432/roarinsight',
  JWT_SECRET: 'a'.repeat(32),
  JWT_EXPIRES_IN: '15m',
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  JWT_REFRESH_EXPIRES_IN: '7d',
};

describe('environment validation', () => {
  it('uses the owner portal origin locally and the deployed frontend in production', () => {
    const development = validationSchema.validate({
      ...requiredEnvironment,
      NODE_ENV: 'development',
    });
    const production = validationSchema.validate({
      ...requiredEnvironment,
      NODE_ENV: 'production',
    });

    expect(development.error).toBeUndefined();
    expect(development.value.FRONTEND_URL).toBe('http://localhost:3010');
    expect(production.error).toBeUndefined();
    expect(production.value.FRONTEND_URL).toBe(
      'https://roarinsightcorp.vercel.app',
    );
  });

  it('rejects insecure frontend origins in production', () => {
    const result = validationSchema.validate({
      ...requiredEnvironment,
      NODE_ENV: 'production',
      FRONTEND_URL: 'http://localhost:3010',
    });

    expect(result.error).toBeDefined();
  });
});
