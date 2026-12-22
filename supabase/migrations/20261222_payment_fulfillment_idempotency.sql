-- MYREL payment / fulfillment idempotency guardrails
-- Additive only: preserves every existing order and transaction.
create unique index if not exists payment_webhook_events_provider_event_uidx
  on public.payment_webhook_events (provider, provider_event_id);

create unique index if not exists orders_supplier_buyer_trx_uidx
  on public.orders (supplier_buyer_trx_id)
  where supplier_buyer_trx_id is not null;

create unique index if not exists payment_transactions_provider_tx_uidx
  on public.payment_transactions (provider, provider_transaction_id)
  where provider_transaction_id is not null;

create index if not exists payment_transactions_order_status_idx
  on public.payment_transactions (order_id, status, created_at desc);

create index if not exists orders_payment_status_created_idx
  on public.orders (payment_status, created_at desc);
