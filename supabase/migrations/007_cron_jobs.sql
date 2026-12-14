-- Миграция 007: Автоматический планировщик уведомлений (pg_cron + pg_net)
--
-- Что это делает:
--   Создаёт задачу внутри базы данных Supabase, которая каждые 15 минут
--   автоматически вызывает /api/cron/notify — отправляет напоминания о записях,
--   благодарности после визита, поздравления с днём рождения и т.д.
--
-- Если расширение pg_cron недоступно (например, в локальном Supabase),
-- миграция пропускается с предупреждением — используйте внешний планировщик
-- (cron-job.org, Vercel Cron, node-cron и т.д.) для вызова /api/cron/notify
-- с заголовком Authorization: Bearer {CRON_SECRET}.
--
-- Значения подставляются из .env автоматически:
--   NEXT_PUBLIC_APP_URL, CRON_SECRET
--
-- ─────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    RAISE NOTICE 'pg_cron недоступен — пропускаю настройку cron-задачи (используйте внешний планировщик)';
    RETURN;
  END IF;

  -- Устанавливаем расширения, если они ещё не созданы (локальный Supabase
  -- предоставляет pg_cron/pg_net, но не активирует их автоматически).
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  CREATE EXTENSION IF NOT EXISTS pg_net;

  -- Удаляем задачу если уже существует (чтобы можно было перезапустить миграцию)
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'pronto-notify') THEN
    PERFORM cron.unschedule('pronto-notify');
  END IF;

  -- Создаём задачу: каждые 15 минут вызываем /api/cron/notify
  -- pg_net.http_get — встроенный в Supabase способ делать HTTP-запросы из базы данных
  PERFORM cron.schedule(
    'pronto-notify',        -- имя задачи (уникальное)
    '*/15 * * * *',         -- расписание: каждые 15 минут
    $cron$
    select net.http_get(
      url     := '${NEXT_PUBLIC_APP_URL}/api/cron/notify',
      headers := jsonb_build_object(
        'Authorization', 'Bearer ${CRON_SECRET}'
      )
    ) as request_id;
    $cron$
  );
END
$$;

-- После запуска можно проверить что задача создана:
-- SELECT * FROM cron.job WHERE jobname = 'pronto-notify';
--
-- Посмотреть историю запусков (последние выполнения):
-- SELECT * FROM cron.job_run_details WHERE jobname = 'pronto-notify' ORDER BY start_time DESC LIMIT 10;
