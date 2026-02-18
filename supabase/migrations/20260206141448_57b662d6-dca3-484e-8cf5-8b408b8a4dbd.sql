-- Add NowPayments columns to transactions table
ALTER TABLE public.transactions 
ADD COLUMN IF NOT EXISTS payment_address text,
ADD COLUMN IF NOT EXISTS nowpayments_id text;

-- Add external_wallet to withdrawals for crypto payouts
ALTER TABLE public.withdrawals 
ADD COLUMN IF NOT EXISTS external_wallet text;

-- Create payment webhooks logging table
CREATE TABLE IF NOT EXISTS public.payment_webhooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id text NOT NULL,
  payment_status text NOT NULL,
  order_id text,
  pay_address text,
  pay_amount numeric,
  pay_currency text,
  actually_paid numeric,
  outcome_amount numeric,
  outcome_currency text,
  raw_payload jsonb,
  signature_valid boolean DEFAULT false,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on payment_webhooks
ALTER TABLE public.payment_webhooks ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for payment_webhooks (only admins and system can access)
CREATE POLICY "Admins can view all webhooks"
ON public.payment_webhooks
FOR SELECT
TO authenticated
USING (public.is_admin(auth.uid()));

-- Create biometric_credentials table for WebAuthn
CREATE TABLE IF NOT EXISTS public.biometric_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  credential_id text NOT NULL UNIQUE,
  public_key text NOT NULL,
  counter integer NOT NULL DEFAULT 0,
  device_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);

-- Enable RLS on biometric_credentials
ALTER TABLE public.biometric_credentials ENABLE ROW LEVEL SECURITY;

-- Users can only manage their own credentials
CREATE POLICY "Users can view own credentials"
ON public.biometric_credentials
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own credentials"
ON public.biometric_credentials
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own credentials"
ON public.biometric_credentials
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Update the assign_admin_on_signup function to include the new admin email
CREATE OR REPLACE FUNCTION public.assign_admin_on_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Auto-assign admin role for specific emails
  IF NEW.email IN ('theyoungtimes2024@gmail.com', 'internationalnewsnetwork365@gmail.com') THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;