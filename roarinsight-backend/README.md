<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ pnpm install
```

Copy `.env.example` to `.env`, configure PostgreSQL and the required JWT secrets in a local
secret store, then apply the Prisma migrations before starting the API. Never commit a real
`.env` file. The API listens on port `3000` and uses the `/api/v1` prefix by default. Its
health and database check is available at `http://localhost:3000/`.

Set `FRONTEND_URL` to the exact frontend origin serving the owner portal (the local example uses
`http://localhost:3002`; change it if your frontend runs on another port).
CORS allows this configured origin and the production frontend at
`https://roarinsightcorp.com` (and `https://www.roarinsightcorp.com`); localhost origins are
enabled only outside production. The legacy Vercel origin remains allowed during the transition.
Set `APP_URL` to the public API origin in deployment. The backend currently uses `DATABASE_URL`;
`DATABASE_URL_POOLED` is not wired into the Prisma runtime or migration configuration.

The Prisma migrations also create the `gbyt_ecommerce`, `paytrain_corp`, and
`lux_let` PostgreSQL schemas in this same database. Product-specific applications
use those namespaces to avoid table and migration collisions; deploy these
migrations before running their own migrations. Their presence does not merge
product accounts or ledgers with the main platform. The integrated PayTrain
customer experience continues to use the main `public` schema's commerce,
invoice, and payment records.

Registration verification and password recovery use Resend. Configure `RESEND_API_KEY` and
`EMAIL_FROM` with a sender domain verified by Resend, and set `FRONTEND_URL` to the frontend
origin that serves `/verify-email` and `/reset-password`. Registration requires verification;
unverified accounts cannot sign in. Email links contain one-time tokens and are not written to
application logs.

The Next.js frontend connects to this API by default. Set
`NEXT_PUBLIC_ROARINSIGHT_API_URL=http://localhost:3000/api/v1` in the frontend environment
if you need to override that address.

## Owner portal and payments

The owner portal is available at `/admin` on the frontend. Sign in with an owner account
provisioned by the seed process. It supports inquiry and quote review, converting an accepted
quote into an order and invoice, order status updates, payment history, and manual bank-transfer
verification. Admin API access is protected by the existing JWT/RBAC guards.

For unpaid invoices the portal can create a 30-day payment link. It stores only a hash of the
link token; creating a new link invalidates the previous one. Customers can choose an enabled
Paystack, Flutterwave, OPay, or PayPal provider, and the frontend verifies the return reference
with the backend. PayPal is currently offered for USD invoices. The owner can enable, disable,
configure, and choose the default gateway in the Payment providers tab; gateway secrets are
AES-256-GCM encrypted in the database and never returned to the frontend.

Set `PAYMENT_CONFIG_ENCRYPTION_KEY` before saving gateway credentials. Generate a dedicated,
random 32-byte key and store it only in the backend deployment secret manager:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Keep the same key across deployments and backups. Losing or rotating it without re-encrypting
stored credentials makes those credentials unavailable. Existing environment variables remain
supported as a fallback until the owner saves provider settings.

Configure the provider webhooks in each merchant dashboard to:

```text
https://YOUR_API_ORIGIN/api/v1/commerce/webhooks/paystack
https://YOUR_API_ORIGIN/api/v1/commerce/webhooks/flutterwave
https://YOUR_API_ORIGIN/api/v1/commerce/webhooks/opay
```

The current provider adapters are Paystack, Flutterwave, OPay, and PayPal. Adding a different
processor still requires an application adapter and tests; the settings screen configures
providers that are already integrated. Test sandbox credentials and webhooks before switching to
live keys. Configure merchant verification and settlement details in each provider dashboard;
the API records payments but does not transfer payouts. Refunds are not initiated by the portal
yet; process them in the provider dashboard and only then update your order records.

The copied `products/paytrainCorp` Django prototype is not a second production service or ledger.
It uses an external Interledger Open Payments adapter and has a separate data model; the
integrated PayTrain experience uses this platform's quote, invoice, and payment records so
customer balances and owner finance reporting stay in one place.

Before deploying the new invoice payment links, run `pnpm exec prisma migrate deploy` against
the intended database. Set `FRONTEND_URL` to the HTTPS frontend origin
(defaults to `https://roarinsightcorp.com` in production) and `APP_URL` to the deployed
API origin. Payment links are emailed to the invoice's customer address using the configured
Resend sender. The public payment page uses the same frontend origin at `/pay/<token>`.

Approved solution-quote invoices support a one-off payment or a customer-selected 3, 6, or 12
monthly-payment plan through the secure invoice link. Customers may pay more than the current
scheduled minimum, and the balance is tracked on the invoice. Course and other non-quote invoices
remain one-off. Apply both outstanding invoice and payment-provider schema migrations before
deploying the updated API.

## Private product files and course video

Private product downloads use Cloudflare R2 S3-compatible presigned uploads/downloads. Course
lesson videos use Cloudflare Stream direct uploads with signed playback tokens. Configure the
`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME` backend secrets,
plus `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_STREAM_API_TOKEN`, and
`CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN`. Leave them unset until Cloudflare is provisioned; the API
returns a service-unavailable response for media operations while unconfigured. Never put these
credentials in the frontend or expose R2 object keys in public product responses.

Create a private R2 bucket and configure its CORS policy to allow the exact admin frontend origin
for `PUT` requests and the `Content-Type` header. Keep public bucket access and public custom
domains disabled. Product managers upload private files in the catalog editor; customers see
download actions in their account only after an order's payment is confirmed. Download links expire
after five minutes.

Create a Cloudflare Stream API token with account-level Stream edit permissions. In Stream, require
signed URLs for uploaded assets and set the configured customer playback hostname. Instructors can
upload videos only to lessons in courses they own (admins/managers can manage any course); playback
tokens are issued only to active or completed enrollees and expire after five minutes. Stream upload
URLs are temporary capabilities and should only be used by the authorized instructor.

Apply the schema change with `pnpm exec prisma migrate deploy` before enabling uploads. Generate the
client/build with `pnpm run build`. No Cloudflare resources or credentials are provisioned by this
application change.

## Compile and run the project

```bash
# development
$ pnpm run start

# watch mode
$ pnpm run start:dev

# production mode
$ pnpm run start:prod
```

## Run tests

```bash
# unit tests
$ pnpm run test

# e2e tests
$ pnpm run test:e2e

# test coverage
$ pnpm run test:cov
```

## Deployment

### Authentication and session guardrails

The owner desk sign-in proxy accepts only `ADMIN`, `SUPER_ADMIN`, and `MANAGER` roles; customer accounts cannot establish an owner desk session. API authorization continues to use the current roles loaded from the database. Sessions use role-based access-token lifetimes, inactivity timeouts, and absolute maximum lifetimes: `SUPER_ADMIN` 5-minute access / 15-minute idle / 4-hour maximum; `ADMIN` 5-minute / 30-minute / 8-hour; `MANAGER` 10-minute / 1-hour / 12-hour; `SUPPORT`, `MODERATOR`, `INSTRUCTOR`, and `AUTHOR` 15-minute / 4-hour / 24-hour; customer, student, and standard user roles 15-minute / 7-day / 30-day. When an account has multiple roles, the strictest policy applies. Unknown or newly introduced roles use the manager-grade policy until explicitly classified. Privileged owner, author, and instructor tabs also sign out and clear the displayed view after the matching idle period. The backend enforces expiration on access-token validation and refresh, so longer-lived browser cookies do not extend server sessions.

### Business intelligence analytics retention

The Business Intelligence reports support 7, 30, and 90-day windows. Analytics events are retained for up to 365 days. The API removes older events at startup, every 12 hours while running, and opportunistically during event ingestion and traffic report requests. Apply the additive `AnalyticsEvent.createdAt` index migration with `pnpm exec prisma migrate deploy` against the production database before deploying the updated API.

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ pnpm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
