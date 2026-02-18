-- Insert demo positions for existing wallets
INSERT INTO public.positions (wallet_id, token, qty, acquired_at, fiat_value_at_purchase, lot_reference)
SELECT 
  w.id,
  'BTC',
  0.15,
  now() - interval '30 days',
  45000 * 0.15,
  'demo-btc-1'
FROM public.wallets w
WHERE NOT EXISTS (
  SELECT 1 FROM public.positions p WHERE p.wallet_id = w.id AND p.token = 'BTC'
)
LIMIT 3;

INSERT INTO public.positions (wallet_id, token, qty, acquired_at, fiat_value_at_purchase, lot_reference)
SELECT 
  w.id,
  'ETH',
  2.5,
  now() - interval '45 days',
  2500 * 2.5,
  'demo-eth-1'
FROM public.wallets w
WHERE NOT EXISTS (
  SELECT 1 FROM public.positions p WHERE p.wallet_id = w.id AND p.token = 'ETH'
)
LIMIT 3;

INSERT INTO public.positions (wallet_id, token, qty, acquired_at, fiat_value_at_purchase, lot_reference)
SELECT 
  w.id,
  'SOL',
  25,
  now() - interval '15 days',
  100 * 25,
  'demo-sol-1'
FROM public.wallets w
WHERE NOT EXISTS (
  SELECT 1 FROM public.positions p WHERE p.wallet_id = w.id AND p.token = 'SOL'
)
LIMIT 3;

INSERT INTO public.positions (wallet_id, token, qty, acquired_at, fiat_value_at_purchase, lot_reference)
SELECT 
  w.id,
  'USDC',
  5000,
  now() - interval '7 days',
  5000,
  'demo-usdc-1'
FROM public.wallets w
WHERE NOT EXISTS (
  SELECT 1 FROM public.positions p WHERE p.wallet_id = w.id AND p.token = 'USDC'
)
LIMIT 3;

-- Insert demo transactions for existing wallets
INSERT INTO public.transactions (wallet_id, type, token, amount, status, created_at, metadata)
SELECT 
  w.id,
  'deposit',
  'BTC',
  0.15,
  'completed',
  now() - interval '30 days',
  '{"source": "external_wallet"}'::jsonb
FROM public.wallets w
LIMIT 3;

INSERT INTO public.transactions (wallet_id, type, token, amount, status, created_at, metadata)
SELECT 
  w.id,
  'trade',
  'ETH',
  2.5,
  'completed',
  now() - interval '25 days',
  '{"side": "buy", "price": 2500}'::jsonb
FROM public.wallets w
LIMIT 3;

INSERT INTO public.transactions (wallet_id, type, token, amount, status, created_at, metadata)
SELECT 
  w.id,
  'trade',
  'SOL',
  25,
  'completed',
  now() - interval '15 days',
  '{"side": "buy", "price": 100}'::jsonb
FROM public.wallets w
LIMIT 3;

INSERT INTO public.transactions (wallet_id, type, token, amount, status, created_at, metadata)
SELECT 
  w.id,
  'deposit',
  'USDC',
  5000,
  'completed',
  now() - interval '7 days',
  '{"source": "bank_transfer"}'::jsonb
FROM public.wallets w
LIMIT 3;

-- Add some pending transactions for realism
INSERT INTO public.transactions (wallet_id, type, token, amount, status, created_at, metadata)
SELECT 
  w.id,
  'withdrawal',
  'USDC',
  500,
  'pending',
  now() - interval '1 day',
  '{"destination": "bank_account"}'::jsonb
FROM public.wallets w
LIMIT 1;

-- Add wallet addresses for transfer feature
UPDATE public.wallets
SET wallet_address = 'vlt_' || substring(id::text, 1, 8) || '_' || substring(md5(random()::text), 1, 6)
WHERE wallet_address IS NULL;