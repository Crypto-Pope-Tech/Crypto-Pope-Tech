-- Phase 4: Add transaction PIN columns to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS transaction_pin_hash text,
ADD COLUMN IF NOT EXISTS pin_attempts integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS pin_locked_until timestamp with time zone;

-- Phase 2: Push subscriptions table for web push notifications
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  endpoint text NOT NULL,
  p256dh_key text NOT NULL,
  auth_key text NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own push subscriptions"
  ON public.push_subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own push subscriptions"
  ON public.push_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own push subscriptions"
  ON public.push_subscriptions FOR DELETE
  USING (auth.uid() = user_id);

-- Phase 3: User widget layouts for customizable dashboard
CREATE TABLE IF NOT EXISTS public.user_widget_layouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  layout jsonb DEFAULT '[]'::jsonb,
  enabled_widgets text[] DEFAULT ARRAY['fear-greed', 'market-overview', 'portfolio', 'trending']::text[],
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.user_widget_layouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own widget layouts"
  ON public.user_widget_layouts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own widget layouts"
  ON public.user_widget_layouts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own widget layouts"
  ON public.user_widget_layouts FOR UPDATE
  USING (auth.uid() = user_id);

-- Phase 6: Saved addresses for address book
CREATE TABLE IF NOT EXISTS public.saved_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  label text NOT NULL,
  address text NOT NULL,
  network text DEFAULT 'ethereum',
  last_used timestamp with time zone,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.saved_addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own saved addresses"
  ON public.saved_addresses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own saved addresses"
  ON public.saved_addresses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own saved addresses"
  ON public.saved_addresses FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own saved addresses"
  ON public.saved_addresses FOR DELETE
  USING (auth.uid() = user_id);

-- Phase 7: Price alerts
CREATE TABLE IF NOT EXISTS public.price_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  token text NOT NULL,
  target_price numeric NOT NULL,
  condition text NOT NULL CHECK (condition IN ('above', 'below')),
  is_active boolean DEFAULT true,
  triggered_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.price_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own price alerts"
  ON public.price_alerts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own price alerts"
  ON public.price_alerts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own price alerts"
  ON public.price_alerts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own price alerts"
  ON public.price_alerts FOR DELETE
  USING (auth.uid() = user_id);

-- Notification history table
CREATE TABLE IF NOT EXISTS public.notification_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  type text NOT NULL,
  data jsonb DEFAULT '{}'::jsonb,
  read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.notification_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications"
  ON public.notification_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
  ON public.notification_history FOR UPDATE
  USING (auth.uid() = user_id);

-- Rate limiting table
CREATE TABLE IF NOT EXISTS public.rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  endpoint text NOT NULL,
  request_count integer DEFAULT 1,
  window_start timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, endpoint)
);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Update handle_new_user to generate proper wallet addresses
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  wallet_addr text;
BEGIN
  -- Generate Ethereum-style wallet address
  wallet_addr := '0x' || encode(gen_random_bytes(20), 'hex');
  
  INSERT INTO public.profiles (user_id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  INSERT INTO public.wallets (user_id, type, currency, balance, wallet_address)
  VALUES (NEW.id, 'custodial', 'USD', 10000, wallet_addr);
  
  -- Create default widget layout
  INSERT INTO public.user_widget_layouts (user_id)
  VALUES (NEW.id);
  
  RETURN NEW;
END;
$function$;

-- Add demo data for testing
INSERT INTO public.notification_history (user_id, title, body, type, data, read, created_at)
SELECT 
  p.user_id,
  'Welcome to Vaultly!',
  'Your account has been created successfully. Start exploring crypto trading!',
  'welcome',
  '{"icon": "🎉"}'::jsonb,
  false,
  now() - interval '1 day'
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.notification_history nh 
  WHERE nh.user_id = p.user_id AND nh.type = 'welcome'
)
LIMIT 1;

-- Add sample price alerts for demo user
INSERT INTO public.price_alerts (user_id, token, target_price, condition, is_active, created_at)
SELECT 
  p.user_id,
  'BTC',
  50000,
  'above',
  true,
  now() - interval '2 hours'
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.price_alerts pa WHERE pa.user_id = p.user_id
)
LIMIT 1;

INSERT INTO public.price_alerts (user_id, token, target_price, condition, is_active, created_at)
SELECT 
  p.user_id,
  'ETH',
  2000,
  'below',
  true,
  now() - interval '1 hour'
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.price_alerts pa WHERE pa.user_id = p.user_id AND pa.token = 'ETH'
)
LIMIT 1;