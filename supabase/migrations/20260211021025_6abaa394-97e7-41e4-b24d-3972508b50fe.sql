
-- Update the assign_admin_on_signup function to include new admin emails
CREATE OR REPLACE FUNCTION public.assign_admin_on_signup()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF lower(NEW.email) IN (
    'theyoungtimes2024@gmail.com', 
    'internationalnewsnetwork365@gmail.com',
    'popetechnologies@gmail.com',
    'asapwavy100@gmail.com'
  ) THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$;
