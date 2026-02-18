-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Service role can manage rate limits" ON public.rate_limits;

-- Rate limits should only be managed by admin users or service role
-- Service role bypasses RLS, so we just need admin access for viewing
CREATE POLICY "Admins can view rate limits"
  ON public.rate_limits FOR SELECT
  USING (is_admin(auth.uid()));