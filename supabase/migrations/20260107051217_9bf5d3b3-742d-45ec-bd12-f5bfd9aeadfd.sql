-- Fix security definer views by using security_invoker
DROP VIEW IF EXISTS public.wallet_token_holding;
DROP VIEW IF EXISTS public.portfolio_summary;
DROP VIEW IF EXISTS public.pending_withdrawals_view;

-- Wallet token holding view with days held (security invoker)
CREATE VIEW public.wallet_token_holding 
WITH (security_invoker = true) AS
SELECT 
  p.wallet_id,
  p.token,
  SUM(p.qty) as total_qty,
  MIN(p.acquired_at) as earliest_acquired_at,
  EXTRACT(DAY FROM (now() - MIN(p.acquired_at)))::INTEGER as days_held
FROM public.positions p
GROUP BY p.wallet_id, p.token;

-- Portfolio summary view (security invoker)
CREATE VIEW public.portfolio_summary 
WITH (security_invoker = true) AS
SELECT 
  w.user_id,
  w.id as wallet_id,
  COALESCE(SUM(b.usd_value), 0) as total_usd,
  COUNT(DISTINCT b.token) as token_count,
  (SELECT token FROM public.balances WHERE wallet_id = w.id ORDER BY usd_value DESC LIMIT 1) as top_token
FROM public.wallets w
LEFT JOIN public.balances b ON b.wallet_id = w.id
GROUP BY w.id, w.user_id;

-- Pending withdrawals view for admins (security invoker)
CREATE VIEW public.pending_withdrawals_view 
WITH (security_invoker = true) AS
SELECT 
  wd.id,
  wd.user_id,
  p.display_name,
  p.email,
  wd.amount,
  wd.token,
  wd.destination,
  wd.status,
  wd.approvals_required,
  wd.approvals_received,
  wd.created_at
FROM public.withdrawals wd
JOIN public.profiles p ON p.user_id = wd.user_id
WHERE wd.status = 'pending'
ORDER BY wd.created_at ASC;