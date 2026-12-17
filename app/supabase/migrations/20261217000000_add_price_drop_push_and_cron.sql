-- Store Expo push token for background price-drop push notifications
-- and register a scheduled pg_cron sweep when project settings are present.

ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS expo_push_token TEXT;

DO $$
DECLARE
  project_url TEXT := current_setting('app.settings.supabase_url', true);
  service_key TEXT := current_setting('app.settings.service_role_key', true);
BEGIN
  IF project_url IS NOT NULL AND service_key IS NOT NULL AND EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('lookai-price-drop-sweep')
    WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'lookai-price-drop-sweep');

    PERFORM cron.schedule(
      'lookai-price-drop-sweep',
      '0 */6 * * *',
      format(
        $job$
        SELECT net.http_post(
          url := %L || '/functions/v1/check-price-drops',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || %L
          ),
          body := '{}'::jsonb
        );
        $job$,
        project_url,
        service_key
      )
    );
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    -- Safe no-op in local/CI databases without pg_cron settings
    NULL;
END $$;
