# RoarInsightCorp frontend

Next.js App Router frontend for the RoarInsightCorp public site and configurable
solution catalogue. Services, projects, brand details, packages, add-ons,
features, estimates and quote requests use the NestJS API.

## Run locally

1. Start the backend API and seed its public catalogue.
2. Copy `.env.example` to `.env.local` and set
   `NEXT_PUBLIC_ROARINSIGHT_API_URL` to the backend API base URL. The example
   also includes the local logo path and verified public social profile URLs.
   Keep the logo at `public/images/logo.png`; use `/images/logo.png` as its URL.
3. Install dependencies and start the frontend:

   ```sh
   npm install
   npm run dev
   ```

The default API base is `http://localhost:8000/api/v1`. Prices are indicative
starting estimates; the backend calculates totals and creates quote requests.
External AI, hosting, messaging and provider usage may be billed separately.

## Owner desk and invoice payments

Open `/admin` to sign in with an administrator account. The portal manages inquiries,
quotes, orders, invoices and payment records. Accepting a quote creates an order and invoice;
the owner can then create a time-limited Paystack payment link and send it to the customer.
Admin access tokens are held in HttpOnly, SameSite cookies by the frontend server routes.

Customers open `/pay/<token>` to review the invoice and continue to Paystack-hosted checkout.
The backend verifies the payment return and accepts signed Paystack webhooks. Never put
provider secret keys in frontend environment variables or send them through this portal.
Refunds are handled in Paystack itself for now. Use test mode until the webhook, settlement
and refund procedures have been verified.

## Customer commerce

The public solution configurator submits quote requests to the commerce API. Customers can
review linked quotes, orders and invoices at `/account/commerce`, browse published products
at `/shop`, manage a signed-in cart at `/cart`, and order academy courses at `/academy`.
Product checkout, course orders and customer invoice payments use Paystack-hosted checkout;
`/checkout/return` verifies the returned reference. Customer commerce API calls pass through
the same-origin `/api/auth/commerce/*` proxy so access and refresh tokens remain in HttpOnly
cookies. Provider webhooks are server-to-server endpoints and do not have frontend pages.

## Customer accounts

The public account routes are `/login`, `/register`, `/forgot-password`, `/reset-password`,
`/verify-email`, `/account` and `/change-password`. The same-origin `/api/auth/*` routes proxy
to the backend and keep customer tokens in HttpOnly cookies. Set `RESEND_API_KEY` and a
Resend-verified `EMAIL_FROM` in the backend’s private environment for registration and
password-recovery email delivery.

## Production checks

```sh
npm run build
npm run start
```

Set `NEXT_PUBLIC_ROARINSIGHT_API_URL` at build time to the deployed API base. The backend
`FRONTEND_URL` must match this site's deployed origin for CORS and invoice return links.
