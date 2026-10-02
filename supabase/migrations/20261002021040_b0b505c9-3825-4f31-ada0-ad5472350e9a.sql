REVOKE ALL ON SCHEMA cron FROM anon, authenticated CASCADE;
REVOKE ALL ON SCHEMA net FROM anon, authenticated CASCADE;
CREATE UNIQUE INDEX IF NOT EXISTS earn_yields_subscription_yield_date_key
  ON public.earn_yields (subscription_id, yield_date);
SELECT cron.unschedule('process-daily-yields')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'process-daily-yields');
SELECT cron.schedule(
  'process-daily-yields',
  '0 0 * * *',
  $$SELECT net.http_post(
    url := 'https://wtpfzaahkimvohpvyhrh.supabase.co/functions/v1/process-daily-yields',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', current_setting('app.settings.supabase_anon_key', true)
    ),
    body := '{"source":"pg_cron"}'::jsonb
  ) AS request_id;$$
);