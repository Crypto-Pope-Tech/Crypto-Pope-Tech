-- Seed price_cache with common crypto tokens
INSERT INTO public.price_cache (token, price_usd, change_24h, price_ts)
VALUES 
  ('BTC', 67245.50, 2.34, now()),
  ('ETH', 3456.78, 1.89, now()),
  ('SOL', 145.32, 4.56, now()),
  ('XRP', 0.6234, -1.23, now()),
  ('ADA', 0.4567, 0.87, now()),
  ('DOGE', 0.1234, 5.67, now()),
  ('DOT', 7.89, -0.45, now()),
  ('MATIC', 0.5678, 2.11, now()),
  ('LINK', 14.56, 3.21, now()),
  ('UNI', 9.87, -0.78, now()),
  ('AVAX', 35.67, 1.45, now()),
  ('ATOM', 8.45, 2.33, now()),
  ('LTC', 84.56, 0.67, now()),
  ('BCH', 456.78, 1.23, now()),
  ('NEAR', 5.67, 3.45, now())
ON CONFLICT (token) DO UPDATE SET 
  price_usd = EXCLUDED.price_usd,
  change_24h = EXCLUDED.change_24h,
  price_ts = now();

-- Add unique constraint on price_cache token if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'price_cache_token_key'
  ) THEN
    ALTER TABLE public.price_cache ADD CONSTRAINT price_cache_token_key UNIQUE (token);
  END IF;
END $$;