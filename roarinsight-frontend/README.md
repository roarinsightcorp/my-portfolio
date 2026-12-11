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

The default API base is `http://localhost:3000/api/v1`. Prices are indicative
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

## Product applications

The separately deployed Lux-Let and Gbyte frontends can be linked from `/products` by setting
`NEXT_PUBLIC_LUX_LET_URL` and `NEXT_PUBLIC_GBYTE_COMMERCE_URL` at build time. Without those
URLs, Lux-Let remains marked as in development and Gbyte opens the main RoarInsight shop.
These are public frontend URLs; database credentials belong only in the respective backend
environments.

## Website assistant

The site-wide assistant answers common questions about RoarInsightCorp and can submit project,
training, partnership, support, or general enquiries to the existing public inquiry API. It
does not store chat history. Set the server-only `OPENAI_API_KEY` environment variable to
enable generated replies; without it, the assistant uses its built-in business FAQ. Optionally
set `OPENAI_MODEL` to choose another compatible Chat Completions model. Never prefix the API
key with `NEXT_PUBLIC_`. When generated replies are enabled, chat messages are sent to OpenAI;
enquiry details are stored by RoarInsight for follow-up. Configure hosting-level rate limits
for `/api/chat` and provider usage limits before enabling AI replies in production.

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

## Search visibility

The site publishes `/robots.txt` and `/sitemap.xml`, uses the company logo for browser and
social previews, and provides canonical URLs and structured business/service/course data.
The sitemap also lists published product and course pages when the public API is available.
Keep published catalogue descriptions accurate and complete; search engines decide when and
where to show pages, and indexing or ranking cannot be guaranteed.

To connect Google Search Console:

1. Add the URL-prefix property `https://roarinsightcorp.com/` in Google Search Console.
2. Choose HTML-tag verification and copy the token value from the `content` attribute.
3. Add it as `GOOGLE_SITE_VERIFICATION` in the frontend's Vercel project environment variables
   for Production, then redeploy.
4. Return to Search Console and verify ownership. Submit
   `https://roarinsightcorp.com/sitemap.xml`, then use URL Inspection to request crawling
   for the homepage and important service, shop, and academy pages.

Do not send account passwords or verification codes through chat. If you later connect a
custom domain, add it as a new Search Console property and verify that property separately.
