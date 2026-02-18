-- Fix security definer view by recreating with SECURITY INVOKER
DROP VIEW IF EXISTS public.earn_summary;

CREATE OR REPLACE VIEW public.earn_summary 
WITH (security_invoker = true) AS
SELECT 
  es.wallet_id,
  es.token,
  es.principal_qty,
  es.status,
  es.user_yield_rate,
  es.platform_yield_rate,
  es.total_user_earned,
  es.total_platform_earned,
  es.created_at,
  es.last_yield_at,
  COALESCE(pc.price_usd, 0) AS current_price,
  es.principal_qty * COALESCE(pc.price_usd, 0) AS principal_value_usd,
  es.total_user_earned * COALESCE(pc.price_usd, 0) AS total_earned_usd
FROM public.earn_subscriptions es
LEFT JOIN public.price_cache pc ON UPPER(es.token) = UPPER(pc.token)
WHERE es.status = 'active';