
-- Create severity and bug status enums
CREATE TYPE public.bug_severity AS ENUM ('low', 'medium', 'high');
CREATE TYPE public.bug_status AS ENUM ('open', 'in-progress', 'resolved');

-- Create bug_reports table
CREATE TABLE public.bug_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity bug_severity NOT NULL DEFAULT 'medium',
  status bug_status NOT NULL DEFAULT 'open',
  browser_info JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.bug_reports ENABLE ROW LEVEL SECURITY;

-- Any authenticated user can insert
CREATE POLICY "Authenticated users can insert bug reports"
  ON public.bug_reports FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can view their own reports
CREATE POLICY "Users can view their own bug reports"
  ON public.bug_reports FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- Admins can update status
CREATE POLICY "Admins can update bug reports"
  ON public.bug_reports FOR UPDATE
  USING (public.is_admin(auth.uid()));

-- Admins can delete bug reports
CREATE POLICY "Admins can delete bug reports"
  ON public.bug_reports FOR DELETE
  USING (public.is_admin(auth.uid()));

-- Trigger for updated_at
CREATE TRIGGER update_bug_reports_updated_at
  BEFORE UPDATE ON public.bug_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
