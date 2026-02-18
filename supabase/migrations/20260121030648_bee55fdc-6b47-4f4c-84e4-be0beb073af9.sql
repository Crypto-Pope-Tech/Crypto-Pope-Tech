-- Create copy_traders table for users who want to be copied
CREATE TABLE public.copy_traders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  display_name TEXT,
  total_profit NUMERIC DEFAULT 0,
  win_rate NUMERIC DEFAULT 0,
  total_trades INTEGER DEFAULT 0,
  followers_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create copy_subscriptions table for users following traders
CREATE TABLE public.copy_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  follower_wallet_id UUID NOT NULL,
  trader_id UUID NOT NULL REFERENCES public.copy_traders(id),
  copy_amount NUMERIC NOT NULL DEFAULT 100,
  copy_ratio NUMERIC NOT NULL DEFAULT 1.0,
  is_active BOOLEAN DEFAULT true,
  total_copied_profit NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_themes table for storing theme preferences
CREATE TABLE public.user_themes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  theme TEXT NOT NULL DEFAULT 'dark',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.copy_traders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copy_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_themes ENABLE ROW LEVEL SECURITY;

-- RLS policies for copy_traders
CREATE POLICY "Copy traders are viewable by everyone"
ON public.copy_traders FOR SELECT
USING (true);

CREATE POLICY "Users can manage their own trader profile"
ON public.copy_traders FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own trader profile"
ON public.copy_traders FOR UPDATE
USING (auth.uid() = user_id);

-- RLS policies for copy_subscriptions
CREATE POLICY "Users can view their own copy subscriptions"
ON public.copy_subscriptions FOR SELECT
USING (EXISTS (
  SELECT 1 FROM wallets WHERE wallets.id = copy_subscriptions.follower_wallet_id AND wallets.user_id = auth.uid()
));

CREATE POLICY "Users can create copy subscriptions"
ON public.copy_subscriptions FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM wallets WHERE wallets.id = copy_subscriptions.follower_wallet_id AND wallets.user_id = auth.uid()
));

CREATE POLICY "Users can update their copy subscriptions"
ON public.copy_subscriptions FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM wallets WHERE wallets.id = copy_subscriptions.follower_wallet_id AND wallets.user_id = auth.uid()
));

CREATE POLICY "Users can delete their copy subscriptions"
ON public.copy_subscriptions FOR DELETE
USING (EXISTS (
  SELECT 1 FROM wallets WHERE wallets.id = copy_subscriptions.follower_wallet_id AND wallets.user_id = auth.uid()
));

-- RLS policies for user_themes
CREATE POLICY "Users can view their own theme"
ON public.user_themes FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own theme"
ON public.user_themes FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own theme"
ON public.user_themes FOR UPDATE
USING (auth.uid() = user_id);

-- Add wallet_address to wallets table if not exists
ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS wallet_address TEXT;

-- Generate wallet addresses for existing wallets that don't have one
UPDATE public.wallets
SET wallet_address = '0x' || substring(md5(random()::text || id::text) for 40)
WHERE wallet_address IS NULL;