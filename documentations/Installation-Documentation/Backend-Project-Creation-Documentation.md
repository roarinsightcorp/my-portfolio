Perfect. Documentation mode ends here.

From now on, we're acting like backend engineers building a production system. We'll make decisions, write code, run migrations, and test features—not write architecture docs.

We'll build this incrementally, committing after each milestone.

## Step 1: Create the Project

If you haven't already:

```bash
mkdir roarinsight-backend
cd roarinsight-backend
```

Create the NestJS project.

Using pnpm (recommended):

```bash
pnpm dlx @nestjs/cli new .
```

or npm:

```bash
npx @nestjs/cli new .
```

Choose your package manager when prompted (I recommend **pnpm**).

---

## Step 2: Verify the Project

Run the application.

```bash
pnpm start:dev
```

You should see something similar to:

```
[Nest] 12345  - Application is running on:
http://localhost:3000
```

Open

```
http://localhost:3000
```

You should get

```
Hello World!
```

---

## Step 3: Clean the Starter Project

Delete the demo code.

```
src/
├── app.controller.ts
├── app.controller.spec.ts
├── app.service.ts
```

We'll replace them with our own modules.

Keep only

```
src/

app.module.ts

main.ts
```

---

## Step 4: Install Core Dependencies

### NestJS

```bash
pnpm add @nestjs/config
```

---

### Prisma

```bash
pnpm add prisma @prisma/client
pnpm dlx prisma init
```

---

### PostgreSQL Driver

```bash
pnpm add pg
```

---

### Authentication

```bash
pnpm add @nestjs/passport passport
pnpm add @nestjs/jwt passport-jwt
pnpm add argon2
```

---

### Validation

```bash
pnpm add class-validator class-transformer
```

---

### Logging

I recommend **Pino** because it's faster and integrates well with NestJS.

```bash
pnpm add nestjs-pino pino pino-pretty
```

---

### API Documentation

```bash
pnpm add @nestjs/swagger swagger-ui-express
```

---

### Environment Validation

```bash
pnpm add joi
```

---

### Utilities

```bash
pnpm add uuid
```

---

## Step 5: Create the Folder Structure

Inside `src`, create:

```
src/
│
├── common/
│   ├── decorators/
│   ├── dto/
│   ├── enums/
│   ├── exceptions/
│   ├── filters/
│   ├── guards/
│   ├── interceptors/
│   ├── interfaces/
│   ├── pipes/
│   ├── utils/
│   └── constants/
│
├── config/
│
├── database/
│
├── modules/
│
│   ├── identity/
│   ├── product/
│   ├── commerce/
│   ├── content/
│   ├── learning/
│   ├── media/
│   ├── community/
│   ├── notification/
│   ├── analytics/
│   └── administration/
```

Don't create files yet—just the directories.

---

## Step 6: Initialize Git

```bash
git init
git add .
git commit -m "Initial NestJS project setup"
```

---

## Step 7: Stop Here

Don't install JWT strategies, create Prisma models, or write authentication code yet.

The correct order is:

```
✅ NestJS Project

↓

✅ Dependencies

↓

✅ Folder Structure

↓

➡ Configure Environment

↓

➡ Configure Prisma

↓

➡ Create First Migration

↓

➡ Create Prisma Service

↓

➡ Configure Global Validation

↓

➡ Configure Logger

↓

➡ Configure Swagger

↓

➡ Build Identity Module

↓

➡ Authentication
```

---

### Your first milestone

Complete Steps 1–7 and let me know when you're done (or if you hit any errors).

Then we'll move to **Phase 2.1: Environment Configuration**, where we'll:

* Create `.env` and `.env.example`
* Configure `@nestjs/config`
* Validate environment variables with Joi
* Set up configuration modules
* Prepare the project for the PostgreSQL connection

We'll build this exactly as it would be done in a production backend, one layer at a time.
