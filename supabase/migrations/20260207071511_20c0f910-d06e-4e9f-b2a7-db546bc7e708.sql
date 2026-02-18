-- Add admin role for internationalnewsnetwork365@gmail.com
INSERT INTO public.user_roles (user_id, role)
VALUES ('6b04beee-afd6-4cef-b680-da9eaa711be4', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;

-- Also ensure theyoungtimes2024@gmail.com gets admin if they sign up
-- The trigger already handles this, but we'll update it to be more robust