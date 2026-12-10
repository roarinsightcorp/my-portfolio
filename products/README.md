# Product applications and shared database

The RoarInsight PostgreSQL database is the shared database server for the
platform and the product applications in this folder. The main backend uses
the `public` schema. Product-specific applications use separate PostgreSQL
schemas in the same database to avoid table-name and migration conflicts:

| Application | Database schema | Database adapter |
| --- | --- | --- |
| RoarInsight main backend | `public` | Prisma |
| Gbyte Ecommerce | `gbyt_ecommerce` | Django |
| CollectLoop / PayTrain prototype | `paytrain_corp` | Django |
| Lux-Let | `lux_let` | Drizzle |

Set the **same private `DATABASE_URL`** value in each backend's deployment
environment. Never commit the URL or put it in a `NEXT_PUBLIC_` variable. The
main Prisma migration creates the three product schemas; deploy that migration
before running product migrations:

```powershell
Set-Location .\roarinsight-backend
pnpm exec prisma migrate deploy
```

Then run each product's normal migration command from its backend/application
directory. Lux-Let's sample seed adds only private draft properties and is
idempotent.

The schemas isolate each product's tables, but do not by themselves provide
shared user accounts or cross-product transactions. The `paytrainCorp` folder
currently describes a CollectLoop scaffold in its root README and a PayTrain
client in its frontend README; treat it as a prototype until that mismatch is
resolved. PayTrain's integrated RoarInsight customer experience should continue
using the main commerce, invoice, and payment API in `public`. Likewise, the
main digital shop uses the main commerce API. Do not deploy prototype backends
as replacements for those integrated workflows without explicitly migrating
their identity and business records.

Pointing apps at the shared database does not copy existing records from a
separate MySQL, SQLite, or PostgreSQL database. Back up and plan a data import
before switching a product that already contains production data.
