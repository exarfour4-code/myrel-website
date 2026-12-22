# MYREL payment and supplier readiness

**Reviewed:** 2026-12-22  
**Decision:** Keep MYREL live checkout disabled until both payment collection and supplier settlement are verified end to end.

## What the current backend does

- The public storefront calls `melo_live_create_invoice`.
- That function is guarded by `MYREL_LIVE_CHECKOUT_ENABLED=true`.
- Before it creates an invoice, it checks the Melo H2H account, production mode, current SKU price, and sufficient prepaid Melo balance.
- It then requests a payment invoice from the legacy Emy Cash / Emypedia endpoint.
- The separate legacy `emycash-create-invoice` Edge Function is retired and returns HTTP 410.
- The existing webhook path includes signature verification and re-checks payment status with the payment provider before marking an order paid. This is safer than accepting a browser callback, but it does not remove the Melo prepaid-balance dependency.

This is not a true postpaid supplier flow. Do not enable the live checkout flag merely to test the button.

## Supplier options checked

| Provider / program | Verified terms | Fit for MYREL |
|---|---|---|
| Melo H2H | Orders debit the reseller's prepaid H2H balance. | Not suitable for buyer-pays-first with zero supplier balance. |
| Algan reseller API | Registration has no initial deposit, but production orders debit one shared reseller balance; the reseller must fund it before ordering. | Not postpaid. |
| Ayoconnect PPOB | Commercial B2B plan; activation requires payment and agreement. Its current FAQ states a Rp25,000,000 minimum transactional deposit. | Not suitable for MYREL's current zero-deposit stage. |
| Omnisaku Partner | Free partner tier; customer pays QRIS on Omnisaku's hosted checkout, fulfillment is handled there, and commission is credited after successful fulfillment and a hold period. | Best verified zero-inventory starting model, but it is a hosted referral/partner flow, not MYREL's own payment checkout. |
| Omnisaku API Production | Production API orders debit the partner/reseller account balance. Development keys use test balance only. | Not postpaid. |
| Omnisaku hosted Reseller catalog | Advertises a storefront with custom store name/prices and customer QRIS checkout, with margin recorded as commission. Availability/pricing pages differ and one current page says reseller registration is closed. | Potential white-label bridge if the provider confirms availability, current fee, and account eligibility. |

## Payment account constraints

Current public onboarding information for Midtrans and Duitku says personal merchants need identity verification including KTP (Duitku also lists NPWP and a matching bank account). Do not build a live payment integration around an unverified personal or borrowed identity.

## MYREL activation gates

Do not open public live checkout until all of the following are confirmed in writing or by provider-issued production credentials:

1. A payment provider accepts MYREL's merchant/account structure and issues valid production credentials.
2. Payment callbacks are authenticated, deduplicated, and reconciled server-side.
3. A supplier explicitly supports either postpaid settlement / credit terms, or a verified customer-direct-to-supplier payment model.
4. A paid order can be fulfilled exactly once; duplicate webhooks and retries cannot create duplicate top-ups.
5. Refund, failed fulfillment, chargeback, and settlement responsibilities are documented.
6. A production end-to-end test succeeds using a real low-value transaction with the account holder's authorization.

## Implementation direction

Keep the existing order, payment transaction, payment webhook, and supplier webhook records. Add a provider adapter only after its real API contract and settlement model are verified. The intended flow is:

`customer payment verified -> payment transaction marked paid -> idempotent supplier dispatch -> supplier callback/status reconciliation -> customer tracking + admin reconciliation`

A supplier that only offers prepaid balance must remain disabled for this buyer-pays-first model.

## Current database verification

At review time:
- `orders`: 14 rows
- `order_status_history`: 13 rows
- `payment_transactions`: 0 rows
- `payment_webhook_events`: 0 rows

Redundant indexes introduced during the payment idempotency work were removed. Existing unique indexes remain in place. No order or transaction rows were deleted.

## Source pages

- Melo H2H overview: https://melostore.id/
- Algan reseller terms: https://algan.id/jadi-reseller
- Ayoconnect PPOB terms and FAQ: https://www.ayoconnect.com/campaign/digital-products-ppob
- Omnisaku partner/reseller program: https://omnisaku.com/program-partner?jenis=ppob
- Omnisaku API integration guide: https://omnisaku.com/dokumentasi-api/panduan
- Omnisaku terms: https://omnisaku.com/pages/terms
- Midtrans merchant requirements: https://midtrans.com/
- Duitku merchant FAQ: https://www.duitku.com/frequently-asked-questions/
