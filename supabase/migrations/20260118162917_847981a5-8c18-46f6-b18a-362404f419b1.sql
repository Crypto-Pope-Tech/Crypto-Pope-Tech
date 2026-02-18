-- Create earn_subscriptions table for Spot Earn feature
-- Users can subscribe their holdings to earn daily yield
CREATE TABLE public.earn_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  principal_qty NUMERIC NOT NULL DEFAULT 0,
  user_yield_rate NUMERIC NOT NULL DEFAULT 0.25, -- 25% to user daily
  platform_yield_rate NUMERIC NOT NULL DEFAULT 0.25, -- 25% to platform daily
  total_user_earned NUMERIC NOT NULL DEFAULT 0,
  total_platform_earned NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'withdrawn')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_yield_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create earn_yields table to track daily yield payouts
CREATE TABLE public.earn_yields (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  subscription_id UUID NOT NULL REFERENCES public.earn_subscriptions(id) ON DELETE CASCADE,
  wallet_id UUID NOT NULL,
  token TEXT NOT NULL,
  principal_at_time NUMERIC NOT NULL,
  user_yield_amount NUMERIC NOT NULL,
  platform_yield_amount NUMERIC NOT NULL,
  yield_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX idx_earn_subscriptions_wallet ON public.earn_subscriptions(wallet_id);
CREATE INDEX idx_earn_subscriptions_status ON public.earn_subscriptions(status);
CREATE INDEX idx_earn_yields_subscription ON public.earn_yields(subscription_id);
CREATE INDEX idx_earn_yields_date ON public.earn_yields(yield_date);

-- Enable RLS
ALTER TABLE public.earn_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.earn_yields ENABLE ROW LEVEL SECURITY;

-- RLS policies for earn_subscriptions
CREATE POLICY "Users can view their own earn subscriptions"
ON public.earn_subscriptions FOR SELECT
USING (EXISTS (
  SELECT 1 FROM wallets 
  WHERE wallets.id = earn_subscriptions.wallet_id 
  AND (wallets.user_id = auth.uid() OR is_admin(auth.uid()))
));

CREATE POLICY "Users can create their own earn subscriptions"
ON public.earn_subscriptions FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM wallets 
  WHERE wallets.id = earn_subscriptions.wallet_id 
  AND wallets.user_id = auth.uid()
));

CREATE POLICY "Users can update their own earn subscriptions"
ON public.earn_subscriptions FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM wallets 
  WHERE wallets.id = earn_subscriptions.wallet_id 
  AND wallets.user_id = auth.uid()
));

-- RLS policies for earn_yields
CREATE POLICY "Users can view their own yield history"
ON public.earn_yields FOR SELECT
USING (EXISTS (
  SELECT 1 FROM wallets 
  WHERE wallets.id = earn_yields.wallet_id 
  AND (wallets.user_id = auth.uid() OR is_admin(auth.uid()))
));

-- Create function to update updated_at
CREATE OR REPLACE FUNCTION public.update_earn_subscription_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER update_earn_subscriptions_updated_at
BEFORE UPDATE ON public.earn_subscriptions
FOR EACH ROW
EXECUTE FUNCTION public.update_earn_subscription_updated_at();

-- Create a view for earn summary
CREATE OR REPLACE VIEW public.earn_summary AS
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