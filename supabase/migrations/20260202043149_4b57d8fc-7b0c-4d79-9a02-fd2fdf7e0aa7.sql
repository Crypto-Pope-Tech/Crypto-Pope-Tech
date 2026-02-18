-- Add more demo data for testing

-- Update existing wallets without addresses
UPDATE public.wallets 
SET wallet_address = '0x' || encode(gen_random_bytes(20), 'hex')
WHERE wallet_address IS NULL OR wallet_address = '';

-- Add demo saved addresses for testing
INSERT INTO public.saved_addresses (user_id, label, address, network, created_at)
SELECT 
  p.user_id,
  'Binance Hot Wallet',
  '0x28c6c06298d514db089934071355e5743bf21d60',
  'ethereum',
  now() - interval '3 days'
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.saved_addresses sa 
  WHERE sa.user_id = p.user_id
)
LIMIT 1;

INSERT INTO public.saved_addresses (user_id, label, address, network, created_at)
SELECT 
  p.user_id,
  'Cold Storage',
  '0x742d35cc6634c0532925a3b844bc9e7595f16739',
  'ethereum',
  now() - interval '1 week'
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.saved_addresses sa 
  WHERE sa.user_id = p.user_id AND sa.label = 'Cold Storage'
)
LIMIT 1;

-- Add more notification history samples
INSERT INTO public.notification_history (user_id, title, body, type, data, read, created_at)
SELECT 
  p.user_id,
  'Deposit Confirmed',
  'Your deposit of 0.5 BTC has been confirmed and credited to your wallet.',
  'deposit',
  '{"amount": 0.5, "token": "BTC", "icon": "✅"}'::jsonb,
  true,
  now() - interval '2 days'
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.notification_history nh 
  WHERE nh.user_id = p.user_id AND nh.type = 'deposit'
)
LIMIT 1;

INSERT INTO public.notification_history (user_id, title, body, type, data, read, created_at)
SELECT 
  p.user_id,
  'Price Alert Triggered',
  'BTC has reached your target price of $45,000',
  'price_alert',
  '{"token": "BTC", "price": 45000, "icon": "📈"}'::jsonb,
  false,
  now() - interval '3 hours'
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.notification_history nh 
  WHERE nh.user_id = p.user_id AND nh.type = 'price_alert'
)
LIMIT 1;

INSERT INTO public.notification_history (user_id, title, body, type, data, read, created_at)
SELECT 
  p.user_id,
  'Copy Trade Executed',
  'Successfully copied CryptoWhale''s BTC long position',
  'copy_trade',
  '{"trader": "CryptoWhale", "token": "BTC", "amount": 100, "icon": "📊"}'::jsonb,
  false,
  now() - interval '6 hours'
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.notification_history nh 
  WHERE nh.user_id = p.user_id AND nh.type = 'copy_trade'
)
LIMIT 1;

INSERT INTO public.notification_history (user_id, title, body, type, data, read, created_at)
SELECT 
  p.user_id,
  'Yield Earned',
  'You earned 0.0012 ETH from your staking position',
  'yield',
  '{"amount": 0.0012, "token": "ETH", "icon": "💰"}'::jsonb,
  true,
  now() - interval '1 day'
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.notification_history nh 
  WHERE nh.user_id = p.user_id AND nh.type = 'yield'
)
LIMIT 1;