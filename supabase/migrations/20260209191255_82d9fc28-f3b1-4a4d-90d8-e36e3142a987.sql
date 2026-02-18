
-- Fix the handle_new_user trigger to use extensions.gen_random_bytes
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  wallet_addr text;
BEGIN
  wallet_addr := '0x' || encode(extensions.gen_random_bytes(20), 'hex');
  
  INSERT INTO public.profiles (user_id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  INSERT INTO public.wallets (user_id, type, currency, balance, wallet_address)
  VALUES (NEW.id, 'custodial', 'USD', 0, wallet_addr);
  
  INSERT INTO public.user_widget_layouts (user_id)
  VALUES (NEW.id);
  
  RETURN NEW;
END;
$function$;

-- Delete demo copy trading data
DELETE FROM public.copy_subscriptions;
DELETE FROM public.copy_traders;

-- Reset all existing balances
UPDATE public.wallets SET balance = 0;
DELETE FROM public.balances;
DELETE FROM public.positions;
