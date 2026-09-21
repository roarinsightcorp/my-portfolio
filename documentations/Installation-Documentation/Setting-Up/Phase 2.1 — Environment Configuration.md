Excellent. Now we stop thinking like a tutorial and start thinking like a production backend team.

The first thing every production application does is **load its configuration correctly**. Nothing else (database, authentication, logging, payments) should initialize until configuration has been validated.

---

# Phase 2.1 — Environment Configuration

## Goal

By the end of this phase, your application should:

* ✅ Load environment variables automatically
* ✅ Validate required variables at startup
* ✅ Fail fast if configuration is invalid
* ✅ Expose configuration through NestJS ConfigService
* ✅ Keep secrets out of source control

---

# Step 1 — Create Environment Files

In the project root, create:

```text
.env
.env.example
```

---

## `.env`

> **Do not commit this file.**

```env
# ==========================
# Application
# ==========================
NODE_ENV=development
PORT=3000
APP_NAME=RoarInsight Backend
API_PREFIX=api
API_VERSION=v1

# ==========================
# Database
# ==========================
DATABASE_URL="postgresql://postgres:password@localhost:5432/roarinsight"

# ==========================
# JWT
# ==========================
JWT_SECRET=CHANGE_THIS_TO_A_LONG_RANDOM_SECRET
JWT_EXPIRES_IN=15m

JWT_REFRESH_SECRET=CHANGE_THIS_TOO
JWT_REFRESH_EXPIRES_IN=30d

# ==========================
# Security
# ==========================
BCRYPT_ROUNDS=12

# ==========================
# Logging
# ==========================
LOG_LEVEL=debug
```

---

## `.env.example`

This is committed to GitHub.

```env
NODE_ENV=
PORT=

DATABASE_URL=

JWT_SECRET=
JWT_EXPIRES_IN=

JWT_REFRESH_SECRET=
JWT_REFRESH_EXPIRES_IN=

BCRYPT_ROUNDS=

LOG_LEVEL=
```

Never put real secrets here.

---

# Step 2 — Ignore Secrets

Open `.gitignore`

Make sure it contains:

```text
.env
.env.local
.env.production
```

---

# Step 3 — Create Configuration Folder

Inside `src/config`

Create:

```text
src/config/

app.config.ts

database.config.ts

jwt.config.ts

validation.ts
```

---

# Step 4 — Create `validation.ts`

This validates every environment variable before the application starts.

```typescript
// src/config/validation.ts

import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),

  PORT: Joi.number().default(3000),

  APP_NAME: Joi.string().required(),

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
```

---

# Step 5 — Configure NestJS

Open:

```text
src/app.module.ts
```

Replace everything with:

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { validationSchema } from './config/validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
      validationSchema,
    }),
  ],
})
export class AppModule {}
```

---

# Step 6 — Test Validation

Start the server.

```bash
pnpm start:dev
```

It should start successfully.

Now intentionally remove:

```env
JWT_SECRET
```

Run again.

You should immediately get a validation error similar to:

```text
Config validation error:

"JWT_SECRET" is required
```

This is exactly what we want.

The application should **never** boot with invalid configuration.

---

# Step 7 — Create Typed Configuration

## `app.config.ts`

```typescript
import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  name: process.env.APP_NAME,
  port: Number(process.env.PORT),
  prefix: process.env.API_PREFIX,
  version: process.env.API_VERSION,
  environment: process.env.NODE_ENV,
}));
```

---

## `database.config.ts`

```typescript
import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
  url: process.env.DATABASE_URL,
}));
```

---

## `jwt.config.ts`

```typescript
import { registerAs } from '@nestjs/config';

export default registerAs('jwt', () => ({
  secret: process.env.JWT_SECRET,
  expiresIn: process.env.JWT_EXPIRES_IN,

  refreshSecret: process.env.JWT_REFRESH_SECRET,
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN,
}));
```

---

# Step 8 — Register Configuration

Update `app.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
import { validationSchema } from './config/validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
      load: [appConfig, databaseConfig, jwtConfig],
      validationSchema,
    }),
  ],
})
export class AppModule {}
```

---

# Step 9 — Verify Configuration Access

Create a temporary controller to verify `ConfigService` works:

```typescript
import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Controller()
export class AppController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  getConfig() {
    return {
      app: this.config.get('app.name'),
      env: this.config.get('app.environment'),
      port: this.config.get('app.port'),
    };
  }
}
```

Visiting:

```text
GET /
```

should return something like:

```json
{
  "app": "RoarInsight Backend",
  "env": "development",
  "port": 3000
}
```

Once confirmed, we'll remove this temporary endpoint.

---

## Milestone Complete

When you've finished this phase, you'll have:

* A validated configuration system.
* Centralized, typed application settings.
* Environment-specific configuration.
* Protection against invalid startup configuration.

After that, we'll move to **Phase 2.2: PostgreSQL + Prisma**, where we'll connect the database, define the initial schema, create the first migration, and build a reusable `PrismaModule` that every future domain will depend on.
