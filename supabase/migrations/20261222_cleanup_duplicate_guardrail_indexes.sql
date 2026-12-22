-- Remove redundant indexes introduced by the payment/fulfillment guardrails.
-- Existing unique indexes already enforce the same uniqueness rules.
-- No rows or constraints are removed.
drop index if exists public.orders_supplier_buyer_trx_uidx;
drop index if exists public.payment_webhook_events_provider_event_uidx;
drop index if exists public.payment_transactions_provider_tx_uidx;
