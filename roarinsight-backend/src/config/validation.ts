// src/config/validation.ts

import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),

  PORT: Joi.number().default(3000),

  APP_NAME: Joi.string().required(),

  FRONTEND_URL: Joi.when('NODE_ENV', {
    is: 'production',
    then: Joi.string()
      .uri({ scheme: ['https'] })
      .default('https://roarinsightcorp.com'),
    otherwise: Joi.string()
      .uri({ scheme: ['http', 'https'] })
      .default('http://localhost:3002'),
  }),

  RESEND_API_KEY: Joi.string().allow('').optional(),

  GEMINI_API_KEY: Joi.string().allow('').optional(),
  GEMINI_USERPROJECT_NAME: Joi.string().allow('').optional(),
  GEMINI_PROJECT_NAME: Joi.string().allow('').optional(),
  GEMINI_PROJECT_ID: Joi.string().allow('').optional(),
  GEMINI_MODEL: Joi.string().default('gemini-3.5-flash-lite'),
  GEMINI_BUDGET_USD: Joi.number().positive().default(3),
  GEMINI_MAX_OUTPUT_TOKENS: Joi.number().integer().min(1).max(2048).default(512),
  GEMINI_MAX_REQUESTS_PER_MINUTE: Joi.number().integer().min(1).default(5),
  GEMINI_MAX_REQUESTS_PER_DAY: Joi.number().integer().min(1).default(1000),
  GEMINI_INPUT_USD_PER_MILLION_TOKENS: Joi.number().positive().default(0.3),
  GEMINI_OUTPUT_USD_PER_MILLION_TOKENS: Joi.number().positive().default(2.5),

  EMAIL_FROM: Joi.string().allow('').optional(),

  PAYSTACK_SECRET_KEY: Joi.string().allow('').optional(),
  PAYSTACK_TEST_SECRET_KEY: Joi.string().allow('').optional(),
  PAYSTACK_LIVE_SECRET_KEY: Joi.string().allow('').optional(),
  PAYSTACK_MODE: Joi.string().valid('TEST', 'LIVE').default('TEST'),

  FLUTTERWAVE_SECRET_KEY: Joi.string().allow('').optional(),

  FLUTTERWAVE_WEBHOOK_HASH: Joi.string().allow('').optional(),

  OPAY_PUBLIC_KEY: Joi.string().allow('').optional(),

  OPAY_SECRET_KEY: Joi.string().allow('').optional(),

  OPAY_MERCHANT_ID: Joi.string().allow('').optional(),

  OPAY_BASE_URL: Joi.string().allow('').optional(),

  PAYPAL_CLIENT_ID: Joi.string().allow('').optional(),

  PAYPAL_CLIENT_SECRET: Joi.string().allow('').optional(),

  PAYPAL_WEBHOOK_ID: Joi.string().allow('').optional(),

  PAYPAL_MODE: Joi.string().valid('sandbox', 'live').default('live'),

  R2_ACCOUNT_ID: Joi.string().allow('').optional(),

  R2_ACCESS_KEY_ID: Joi.string().allow('').optional(),

  R2_SECRET_ACCESS_KEY: Joi.string().allow('').optional(),

  R2_BUCKET_NAME: Joi.string().allow('').optional(),

  CLOUDFLARE_ACCOUNT_ID: Joi.string().allow('').optional(),

  CLOUDFLARE_STREAM_API_TOKEN: Joi.string().allow('').optional(),

  CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN: Joi.string().allow('').optional(),

  API_PREFIX: Joi.string().required(),

  API_VERSION: Joi.string().required(),

  DATABASE_URL: Joi.string().required(),

  JWT_SECRET: Joi.string().min(32).required(),

  JWT_EXPIRES_IN: Joi.string().required(),

  JWT_REFRESH_SECRET: Joi.string().min(32).required(),

  JWT_REFRESH_EXPIRES_IN: Joi.string().required(),

  PAYMENT_CONFIG_ENCRYPTION_KEY: Joi.string().allow('').optional(),

  BCRYPT_ROUNDS: Joi.number().default(12),

  LOG_LEVEL: Joi.string()
    .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace')
    .default('info'),
});
