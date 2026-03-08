SELECT cron.schedule(
  'process-daily-yields',
  '0 0 * * *',
  $$
  SELECT net.http_post(
    url:='https://wtpfzaahkimvohpvyhrh.supabase.co/functions/v1/process-daily-yields',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind0cGZ6YWFoa2ltdm9ocHZ5aHJoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3NTQzNDEsImV4cCI6MjA4MzMzMDM0MX0.aNBNIHMfX7NBtkn0u9TNhuninJnpwZPflLwRW1REayc"}'::jsonb,
    body:='{}'::jsonb
  ) AS request_id;
  $$
);