-- Paste into the Supabase SQL editor. Read-only: it changes nothing. "true" means that step is on the live database.
select to_regprocedure('public.ext_get_chart(text)') is not null                              as "0010 shared charts",
       to_regclass('public.ext_feedback') is not null                                      as "0012 feedback",
       to_regprocedure('public.ext_purge_my_deleted_watchlist()') is not null              as "0013 watchlist delete",
       to_regclass('public.ext_alert_log') is not null                                     as "0014 alert emails",
       exists(select 1 from pg_proc where proname like 'ext%waitlist%' and prosrc like '%email_confirmed_at%') as "0019 waitlist check",
       exists(select 1 from pg_proc where proname = 'ext_purge_old_data' and prosrc like '%observations%') as "0020 old data cleanup",
       to_regclass('public.ext_prices') is not null                                        as "0021 compact storage",
       exists(select 1 from pg_proc where proname = 'ext_watchlist_limit' and prosrc like '%constant int := 50%') as "0022 limit of 50",
       (select coalesce(sum(n_live_tup), 0) from pg_stat_user_tables where relname in ('ext_price_observations','ext_prices')) as "shared price rows (approx.)";
