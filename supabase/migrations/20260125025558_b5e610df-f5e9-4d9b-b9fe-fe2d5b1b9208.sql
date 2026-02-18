-- Insert sample copy traders for demo purposes
INSERT INTO public.copy_traders (user_id, display_name, total_profit, win_rate, total_trades, followers_count, is_active)
VALUES 
  (gen_random_uuid(), 'CryptoWhale', 156.78, 78.5, 342, 1247, true),
  (gen_random_uuid(), 'DiamondHands', 89.34, 72.3, 189, 856, true),
  (gen_random_uuid(), 'BTCMaxi', 234.56, 81.2, 567, 2341, true),
  (gen_random_uuid(), 'AltcoinHunter', 67.89, 65.8, 423, 534, true),
  (gen_random_uuid(), 'SwingTrader', 112.45, 74.6, 298, 789, true),
  (gen_random_uuid(), 'DeFiKing', 178.23, 79.1, 456, 1567, true),
  (gen_random_uuid(), 'MoonShot', 45.67, 62.4, 234, 423, true),
  (gen_random_uuid(), 'SmartMoney', 198.90, 83.7, 612, 2890, true)
ON CONFLICT DO NOTHING;