
-- Add admin roles for specified email users
-- First get the user IDs from profiles table, then insert into user_roles
INSERT INTO public.user_roles (user_id, role)
SELECT p.user_id, 'admin'::app_role
FROM public.profiles p
WHERE p.email IN ('Popetechnologies@gmail.com', 'Asapwavy100@gmail.com', 'popetechnologies@gmail.com', 'asapwavy100@gmail.com')
ON CONFLICT (user_id, role) DO NOTHING;
