# RoarInsight Corp Paystack Architecture

Status: RoarInsight production is configured for Paystack LIVE; TEST credentials remain available for development and preview. The owner has approved the current personal-name payout account as RoarInsight's settlement destination until the business upgrades to a corporate account. No live payment was initiated during launch verification.

## Recommended model

Use one Paystack merchant account for RoarInsight Corp, with the RoarInsight backend as the payment orchestration and reconciliation layer. Keep the business's merchant revenue in the company payout account. Use Paystack subaccounts and splits only for documented partner/vendor shares that must settle directly to another party.

## Payment flows

| RoarInsight flow | Paystack use | System of record |
| --- | --- | --- |
| Website shop and academy purchases | One-time checkout | Backend commerce order, invoice, and payment ledger |
| Custom services and client projects | Invoice or secure one-time payment link after scope/pricing approval | Backend invoice and payment ledger |
| Support Intelligence subscription | Monthly recurring plan created by the backend in the active environment when checkout starts | Backend subscription and credit ledger |
| Support Intelligence credit top-up | One-time checkout | Backend credit purchase and ledger |

The website/backend should remain the source of truth for products and fulfilment. Dashboard products or payment pages can be added for standalone/manual sales, but should not duplicate the website catalogue unless there is a specific operations need.

## Environment and webhook controls

- Keep Paystack TEST and LIVE settings independent. Never use test keys or test plan codes for live transactions.
- Production backend `PAYSTACK_MODE` is set to `LIVE`; the mode-aware commerce gateway selects `PAYSTACK_LIVE_SECRET_KEY` or `PAYSTACK_TEST_SECRET_KEY` to match that setting.
- TEST webhook is configured to `https://my-portfolio-bvlc.vercel.app/api/v1/commerce/webhooks/paystack`.
- LIVE and TEST webhook URLs point to `https://my-portfolio-bvlc.vercel.app/api/v1/commerce/webhooks/paystack`.
- LIVE and TEST callback URLs point to `https://roarinsightcorp.com/checkout/return`. Support purchases pass their dedicated `/support?payment=return` callback directly during checkout.
- The backend shared webhook verifies Paystack signatures, routes support subscription/top-up events, and acknowledges unrelated commerce references. Monitor deliveries and reconcile successful transactions against backend records.
- Keep the configured callback URL aligned with the relevant website return route, but rely on server-side verification and webhook reconciliation to grant access or credits.

## Settlement and split policy

- Company-originated revenue should settle to the verified company payout account in Paystack Settings > Accounts.
- A subaccount is a payee/partner settlement destination; a split transfers part of each qualifying transaction to that subaccount. Do not attach a 100% subaccount split to general RoarInsight sales.
- The TEST dashboard currently has one 100% subaccount split associated with an individual-named beneficiary and no active split groups. It is not used by website or Support checkout code. Leave it unused; remove it only if the owner wants to clean up legacy test data.
- The LIVE dashboard has one enabled NGN payout account whose beneficiary is in the owner's personal name. The owner has approved it as the temporary RoarInsight settlement destination; leave it in place until the business upgrades to a corporate payout account.
- For future partner sales, document each partner, product scope, split percentage, fee bearer, effective date, and approval, then create/use a dedicated subaccount or saved split only for those transactions.

## Catalogue and pricing

- The TEST Paystack catalogue currently has no dashboard products or active recurring plans.
- This does not block the website flow: commerce products are managed by the RoarInsight backend, and Support recurring plans are provisioned by the backend on demand and saved separately per environment.
- Support billing is enabled with the approved Starter plan and Mini Top-up. Keep other plans/packages inactive until they are deliberately approved.
- For services with discovery-based or custom pricing, issue an invoice/payment link for the final approved quote instead of creating fixed public prices from indicative website estimates.

## Reconciliation and operating controls

1. Treat the backend payment ledger as the operational record; reconcile it daily against Paystack transactions and settlements.
2. Track product/service category, order or invoice ID, customer/workspace ID, environment, Paystack reference, gross amount, fees, net settlement, refunds, and disputes.
3. Verify payment status, reference, amount, and currency before fulfilment; make webhook processing idempotent and monitor failed deliveries.
4. Assign an owner for refunds/disputes and a monthly review of plan prices, credits, settlement balances, and failed renewals.
5. Enable Paystack two-factor authentication and restrict dashboard access to named staff who need it.

## Decisions required before live account changes

- The owner has confirmed that the current personal-name payout account is the authorized temporary settlement destination; revisit it when RoarInsight upgrades to a corporate payout account.
- No separate ngrok integration remains in use; LIVE and TEST now use the production backend webhook.
- RoarInsight is the sole recipient; no partner/vendor split is part of the current design.
- Website commerce and Support Intelligence use the single RoarInsight merchant account.

