-- Track when a price-drop alert was last sent so scheduled sweeps
-- do not send duplicate notifications for the same price drop.

ALTER TABLE public.saved_products
  ADD COLUMN IF NOT EXISTS last_price_alert_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_saved_products_tracked_targets
  ON public.saved_products (target_price_usd)
  WHERE target_price_usd IS NOT NULL;
