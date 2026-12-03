// src/config/validation.ts

import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),

  PORT: Joi.number().default(3000),

  APP_NAME: Joi.string().required(),

  FRONTEND_URL: Joi.string().uri().default('http://localhost:3000'),

  RESEND_API_KEY: Joi.string().allow('').optional(),

  EMAIL_FROM: Joi.string().allow('').optional(),

  API_PREFIX: Joi.string().required(),

  API_VERSION: Joi.string().required(),

  DATABASE_URL: Joi.string().required(),

  JWT_SECRET: Joi.string().min(32).required(),

  JWT_EXPIRES_IN: Joi.string().required(),

  JWT_REFRESH_SECRET: Joi.string().min(32).required(),

  JWT_REFRESH_EXPIRES_IN: Joi.string().required(),

  BCRYPT_ROUNDS: Joi.number().default(12),

  LOG_LEVEL: Joi.string()
    .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace')
    .default('info'),
});
