-- 0021: compact price storage, and keep the day a price was really seen. Run in the Supabase SQL editor after 0020. Safe to run twice.
-- WHAT CHANGES: each product key is stored once (ext_products), each account gets a small number (ext_user_refs), prices are whole paise,
-- a chart is two number lists, and only the indexes the functions use are kept. The functions keep their names, arguments and results,
-- so installed copies of the extension need no update. The one visible difference: in a data export, "site" is the domain part of the product key.
-- NOTHING IS THROWN AWAY: old rows are copied, compared row by row, and the old tables are only RENAMED to *_v1. If anything differs, the whole file
-- is rolled back. Drop the *_v1 tables later with docs/drop-old-price-tables.sql, once you are satisfied.
-- DELAYED PRICES: ext_upsert_observations now keeps the time the browser saw the price (accepted up to 48 hours back, never in the future),
-- so a price queued offline no longer lands on the day it was uploaded. The daily cap counts by the day the server received it.
-- IF IT STOPS on "fractions of a paisa": old rows with more than two decimals exist. Remove them, then run this file again:
--   delete from public.ext_price_observations where price * 100 <> trunc(price * 100) or (mrp is not null and mrp * 100 <> trunc(mrp * 100));
-- Never replay an older migration after this one: it can put the old functions back. If you did, run this file again.
begin;

create table if not exists public.ext_products (
  id          int generated always as identity primary key,
  product_key text not null unique check (public.ext_valid_key(product_key))
);
create table if not exists public.ext_user_refs (
  ref     int generated always as identity primary key,
  user_id uuid not null unique references auth.users(id) on delete cascade
);
create table if not exists public.ext_prices (
  product_id  int  not null references public.ext_products(id),
  user_ref    int  not null references public.ext_user_refs(ref) on delete cascade,
  day         date not null,                                              -- UTC day of observed_at
  observed_at timestamptz not null,
  received    date not null default ((now() at time zone 'UTC')::date),   -- the daily upload cap counts this, so an older date cannot get round it
  price       int  not null check (price > 0 and price < 1000000000),     -- paise
  mrp         int  check (mrp is null or (mrp > 0 and mrp < 1000000000)), -- paise
  src         text check (src in ('jsonld','dom','meta','bg')),
  primary key (product_id, day, user_ref, price)
);
create index if not exists ext_prices_user_idx on public.ext_prices (user_ref, received);
create index if not exists ext_prices_day_idx on public.ext_prices using brin (day);
create table if not exists public.ext_charts (
  product_id    int      not null references public.ext_products(id),
  user_ref      int      not null references public.ext_user_refs(ref) on delete cascade,
  range_days    smallint not null check (range_days between 5 and 400),
  days          smallint[] not null,   -- days since 1970-01-01
  paise         int[]    not null,
  current_paise int      not null check (current_paise > 0 and current_paise < 1000000000),
  captured_at   timestamptz not null default now(),
  primary key (product_id, user_ref, range_days),
  check (cardinality(days) between 2 and 130 and cardinality(paise) = cardinality(days))
);
create index if not exists ext_charts_user_idx on public.ext_charts (user_ref, captured_at);

comment on table public.ext_products is 'HAULS ext: each product key once. No direct access.';
comment on table public.ext_user_refs is 'HAULS ext: small number per contributing account (removed with the account or its data). No direct access.';
comment on table public.ext_prices is 'HAULS ext: crowd-sourced prices, compact. Written by ext_upsert_observations(), read only via ext_price_history().';
comment on table public.ext_charts is 'HAULS ext: opt-in chart series as two number lists. Written by ext_submit_chart(), read as consensus by ext_get_chart().';
alter table public.ext_products enable row level security;
alter table public.ext_user_refs enable row level security;
alter table public.ext_prices enable row level security;
alter table public.ext_charts enable row level security;
revoke all on public.ext_products, public.ext_user_refs, public.ext_prices, public.ext_charts from public, anon, authenticated;
revoke all on sequence public.ext_products_id_seq, public.ext_user_refs_ref_seq from public, anon, authenticated;

-- ---------- move the old rows, verify, rename (one transaction) ----------
do $move$
declare bad bigint;
begin
  -- an older migration replayed after 0021 can recreate an empty ext_price_observations: drop that empty one
  if to_regclass('public.ext_price_observations') is not null and to_regclass('public.ext_price_observations_v1') is not null then
    if exists (select 1 from public.ext_price_observations) then raise exception '0021: both ext_price_observations and ext_price_observations_v1 hold data. Nothing was changed.'; end if;
    drop table public.ext_price_observations;
  end if;
  if to_regclass('public.ext_price_observations') is not null then
    lock table public.ext_price_observations in access exclusive mode;
    select count(*) into bad from public.ext_price_observations where price * 100 <> trunc(price * 100) or (mrp is not null and mrp * 100 <> trunc(mrp * 100));
    if bad > 0 then raise exception '0021: % price rows have fractions of a paisa and cannot be stored exactly. Nothing was changed.', bad; end if;
    insert into public.ext_products (product_key) select distinct product_key from public.ext_price_observations on conflict do nothing;
    insert into public.ext_user_refs (user_id) select distinct user_id from public.ext_price_observations on conflict do nothing;
    insert into public.ext_prices (product_id, user_ref, day, observed_at, received, price, mrp, src)
      select p.id, u.ref, o.observed_day, o.observed_at, (o.created_at at time zone 'UTC')::date, (o.price * 100)::int, (o.mrp * 100)::int, o.src
      from public.ext_price_observations o join public.ext_products p using (product_key) join public.ext_user_refs u using (user_id)
      on conflict do nothing;
    select count(*) into bad from (
      select user_id, product_key, observed_day, observed_at, (created_at at time zone 'UTC')::date, price, mrp, src from public.ext_price_observations
      except
      select u.user_id, p.product_key, n.day, n.observed_at, n.received, n.price::numeric / 100, n.mrp::numeric / 100, n.src
      from public.ext_prices n join public.ext_products p on p.id = n.product_id join public.ext_user_refs u on u.ref = n.user_ref) d;
    if bad > 0 then raise exception '0021: % price rows differ after copying. Nothing was changed.', bad; end if;
    alter table public.ext_price_observations rename to ext_price_observations_v1;
  end if;

  -- an older migration replayed after 0021 can recreate an empty ext_chart_series: drop that empty one
  if to_regclass('public.ext_chart_series') is not null and to_regclass('public.ext_chart_series_v1') is not null then
    if exists (select 1 from public.ext_chart_series) then raise exception '0021: both ext_chart_series and ext_chart_series_v1 hold data. Nothing was changed.'; end if;
    drop table public.ext_chart_series;
  end if;
  if to_regclass('public.ext_chart_series') is not null then
    lock table public.ext_chart_series in access exclusive mode;
    select count(*) into bad from public.ext_chart_series c where c.current_price * 100 <> trunc(c.current_price * 100)
      or exists (select 1 from jsonb_array_elements(c.series) e(v) where (e.v ->> 0)::numeric <> trunc((e.v ->> 0)::numeric) or (e.v ->> 0)::numeric not between 0 and 32767 or (e.v ->> 1)::numeric * 100 <> trunc((e.v ->> 1)::numeric * 100) or jsonb_array_length(e.v) <> 2);
    if bad > 0 then raise exception '0021: % charts cannot be stored exactly. Nothing was changed.', bad; end if;
    insert into public.ext_products (product_key) select distinct product_key from public.ext_chart_series on conflict do nothing;
    insert into public.ext_user_refs (user_id) select distinct user_id from public.ext_chart_series on conflict do nothing;
    insert into public.ext_charts (product_id, user_ref, range_days, days, paise, current_paise, captured_at)
      select p.id, u.ref, c.range_days,
             array(select (e.v ->> 0)::smallint from jsonb_array_elements(c.series) with ordinality e(v, k) order by k),
             array(select ((e.v ->> 1)::numeric * 100)::int from jsonb_array_elements(c.series) with ordinality e(v, k) order by k),
             (c.current_price * 100)::int, c.captured_at
      from public.ext_chart_series c join public.ext_products p using (product_key) join public.ext_user_refs u using (user_id)
      on conflict do nothing;
    select count(*) into bad from public.ext_chart_series c
      where not exists (select 1 from public.ext_charts n join public.ext_products p on p.id = n.product_id join public.ext_user_refs u on u.ref = n.user_ref
        where p.product_key = c.product_key and u.user_id = c.user_id and n.range_days = c.range_days and n.captured_at = c.captured_at and n.current_paise::numeric / 100 = c.current_price
          and (select jsonb_agg(jsonb_build_array(x.d, x.v::numeric / 100) order by x.k) from unnest(n.days, n.paise) with ordinality x(d, v, k)) = c.series);
    if bad > 0 then raise exception '0021: % charts differ after copying. Nothing was changed.', bad; end if;
    alter table public.ext_chart_series rename to ext_chart_series_v1;
  end if;
end $move$;

-- ---------- helper: this account's number (never callable by users) ----------
create or replace function public.ext_user_ref(p_uid uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare r int;
begin
  select ref into r from public.ext_user_refs where user_id = p_uid;
  if r is null then
    insert into public.ext_user_refs (user_id) values (p_uid) on conflict (user_id) do nothing;
    select ref into r from public.ext_user_refs where user_id = p_uid;
  end if;
  return r;
end $$;
revoke all on function public.ext_user_ref(uuid) from public, anon, authenticated;

-- ---------- erase one account's shared prices, in the new tables and in the *_v1 copies while they exist ----------
create or replace function public.ext_erase_shared(p_uid uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare r int; n int := 0;
begin
  select ref into r from public.ext_user_refs where user_id = p_uid;
  if r is not null then
    delete from public.ext_prices where user_ref = r; get diagnostics n = row_count;
    delete from public.ext_user_refs where ref = r; -- cascades to this account's charts
  end if;
  if to_regclass('public.ext_price_observations_v1') is not null then execute 'delete from public.ext_price_observations_v1 where user_id = $1' using p_uid; end if;
  if to_regclass('public.ext_chart_series_v1') is not null then execute 'delete from public.ext_chart_series_v1 where user_id = $1' using p_uid; end if;
  return n;
end $$;
revoke all on function public.ext_erase_shared(uuid) from public, anon, authenticated;

create or replace function public.ext_upsert_observations(p_rows jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid(); today date := (now() at time zone 'UTC')::date;
  r jsonb; n int := 0; c int; i int := 0; room int; me int; pid int; k text; pr numeric; m numeric; seen timestamptz;
begin
  if uid is null or p_rows is null or jsonb_typeof(p_rows) <> 'array' then return 0; end if;
  if jsonb_array_length(p_rows) > 50 or octet_length(p_rows::text) > 40000 then return 0; end if;
  if not coalesce((select contribute from public.ext_profiles where id = uid), false) then return 0; end if;
  me := public.ext_user_ref(uid);
  select 500 - count(*) into room from public.ext_prices where user_ref = me and received = today;
  for r in select * from jsonb_array_elements(p_rows) loop
    i := i + 1; exit when i > 50 or n >= room;
    continue when jsonb_typeof(r) <> 'object' or octet_length(r::text) > 800;
    begin
      k := r->>'product_key'; pr := round((r->>'price')::numeric, 2); m := round(nullif(r->>'mrp','')::numeric, 2);
      continue when k is null or not public.ext_valid_key(k) or pr is null or pr <= 0 or pr >= 10000000 or (m is not null and (m <= 0 or m >= 10000000));
      continue when r->>'site' is not null and not public.ext_valid_text(r->>'site', 60);
      begin seen := (r->>'observed_at')::timestamptz; exception when others then seen := null; end;
      if seen is null or seen < now() - interval '48 hours' or seen > now() then seen := now(); end if;
      select id into pid from public.ext_products where product_key = k;
      if pid is null then
        insert into public.ext_products (product_key) values (k) on conflict (product_key) do nothing;
        select id into pid from public.ext_products where product_key = k;
      end if;
      insert into public.ext_prices (product_id, user_ref, day, observed_at, price, mrp, src)
      values (pid, me, (seen at time zone 'UTC')::date, seen, (pr * 100)::int, (m * 100)::int, r->>'src')
      on conflict do nothing;
      get diagnostics c = row_count; n := n + c;
    exception when others then null; -- bad row (check/cast violation): skip
    end;
  end loop;
  return n;
end $$;

create or replace function public.ext_price_history(p_key text, p_days int default 365, p_min_reporters int default 3)
returns table (day date, median_price numeric, min_price numeric, max_price numeric, reporters int)
language sql stable security definer set search_path = '' as $$
  with per_user as (
    select o.day as d, o.user_ref, (percentile_cont(0.5) within group (order by o.price::numeric / 100))::numeric as p
    from public.ext_prices o join public.ext_products k on k.id = o.product_id
    where auth.uid() is not null and length(p_key) <= 200 and k.product_key = p_key
    group by o.day, o.user_ref
  ), med as (select percentile_cont(0.5) within group (order by p) as m from per_user), agg as (
    select u.d, (percentile_cont(0.5) within group (order by u.p))::numeric as med_p, min(u.p) as lo, max(u.p) as hi, count(*)::int as n
    from per_user u, med
    where u.d >= (now() at time zone 'UTC')::date - least(greatest(coalesce(p_days, 365), 1), 1500)
      and u.p between med.m * 0.4 and med.m * 2.5
    group by u.d
  )
  select a.d, a.med_p, case when a.n >= 5 then a.lo else a.med_p end, case when a.n >= 5 then a.hi else a.med_p end, a.n
  from agg a
  where a.n >= greatest(coalesce(p_min_reporters, 3), 3)
  order by a.d;
$$;

create or replace function public.ext_submit_chart(p_key text, p_range int, p_series jsonb, p_current numeric) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid(); today int := (current_date - date '1970-01-01'); n int; i int; d int; first_d int; prev int := -1; pr numeric; lo numeric; hi numeric; lastp numeric; el jsonb; wrote int; om numeric; oc int; me int; pid int;
begin
  if uid is null then return false; end if;
  if p_key is null or not public.ext_valid_key(p_key) or p_range is null or p_range not in (30, 90, 365) then return false; end if;
  if p_current is null or p_current < 1 or p_current >= 10000000 or scale(p_current) > 2 then return false; end if;
  if p_series is null or jsonb_typeof(p_series) <> 'array' or octet_length(p_series::text) > 4000 then return false; end if;
  n := jsonb_array_length(p_series); if n < 2 or n > 130 then return false; end if;
  if not coalesce((select contribute from public.ext_profiles where id = uid), false) then return false; end if;
  if (select created_at from public.ext_profiles where id = uid) > now() - interval '3 days' then return false; end if;
  me := public.ext_user_ref(uid);
  if (select count(*) from public.ext_charts where user_ref = me and captured_at >= date_trunc('day', now() at time zone 'UTC') at time zone 'UTC') >= 200 then return false; end if;
  begin
    for i in 0..n - 1 loop
      el := p_series -> i;
      if jsonb_typeof(el) <> 'array' or jsonb_array_length(el) <> 2 or jsonb_typeof(el -> 0) <> 'number' or jsonb_typeof(el -> 1) <> 'number' then return false; end if;
      if (el ->> 0) !~ '^[0-9]{5}$' then return false; end if;
      d := (el ->> 0)::int; pr := (el ->> 1)::numeric;
      if d <= prev or d < today - 410 or d > today + 1 or pr < 1 or pr >= 10000000 or scale(pr) > 2 then return false; end if;
      if i = 0 then first_d := d; end if;
      prev := d; lo := least(coalesce(lo, pr), pr); hi := greatest(coalesce(hi, pr), pr); lastp := pr;
    end loop;
  exception when others then return false; end;
  if hi > lo * 20 or prev - first_d > p_range + 7 then return false; end if;
  if abs(lastp - p_current) > greatest(p_current * 0.01, 1) then return false; end if;
  select percentile_cont(0.5) within group (order by o.price::numeric / 100), count(distinct o.user_ref) into om, oc
    from public.ext_prices o join public.ext_products k on k.id = o.product_id where k.product_key = p_key and o.day >= current_date - 14;
  if oc >= 3 and (p_current < om * 0.7 or p_current > om * 1.3) then return false; end if; -- anchored to what other readers saw this fortnight
  insert into public.ext_products (product_key) values (p_key) on conflict (product_key) do nothing;
  select id into pid from public.ext_products where product_key = p_key;
  insert into public.ext_charts as c (product_id, user_ref, range_days, days, paise, current_paise)
  values (pid, me, p_range,
    array(select (e.v ->> 0)::smallint from jsonb_array_elements(p_series) with ordinality e(v, k) order by k),
    array(select ((e.v ->> 1)::numeric * 100)::int from jsonb_array_elements(p_series) with ordinality e(v, k) order by k),
    (p_current * 100)::int)
  on conflict (product_id, user_ref, range_days) do update set days = excluded.days, paise = excluded.paise, current_paise = excluded.current_paise, captured_at = now()
    where c.captured_at < now() - interval '6 hours';
  get diagnostics wrote = row_count;
  return wrote > 0;
end $$;

create or replace function public.ext_get_chart(p_key text)
returns table (day date, price numeric, reporters int)
language sql stable security definer set search_path = '' set statement_timeout = '2s' as $$
  with mine as (select id from public.ext_products where length(p_key) <= 200 and product_key = p_key),
  src as (
    select c.user_ref, c.days, c.paise from public.ext_charts c join mine on mine.id = c.product_id
    where c.captured_at > now() - interval '400 days'
      and c.user_ref in (select u.user_ref from public.ext_charts u join mine m on m.id = u.product_id group by u.user_ref order by max(u.captured_at) desc limit 50) -- the 50 newest DISTINCT readers (a few ranges each)
  ), pts as (
    select s.user_ref, (date '1970-01-01' + e.d::int) as d, e.v::numeric / 100 as p from src s, unnest(s.days, s.paise) as e(d, v)
  ), per_user as (
    select user_ref, d, (percentile_cont(0.5) within group (order by p))::numeric as p from pts where d >= current_date - 410 group by user_ref, d
  ), med as (select percentile_cont(0.5) within group (order by p) as m from per_user),
  ok as (select u.* from per_user u, med where u.p between med.m * 0.4 and med.m * 2.5),
  agg as (select d, (percentile_cont(0.5) within group (order by p))::numeric as price, count(*)::int as n, min(p) as lo, max(p) as hi from ok group by d)
  select d, price, n from agg where auth.uid() is not null and n >= 3 order by d limit 800;
$$;

create or replace function public.ext_forget_my_observations() returns int
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  return public.ext_erase_shared(uid);
end $$;

create or replace function public.ext_delete_my_data() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); em text;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  select email into em from auth.users where id = uid and email_confirmed_at is not null;
  perform public.ext_erase_shared(uid);
  delete from public.ext_watchlist where user_id = uid;
  delete from public.ext_alert_log where user_id = uid;
  delete from public.ext_user_settings where user_id = uid;
  delete from public.ext_profiles where id = uid;
  if em is not null then delete from public.waitlist where lower(email) = lower(em) and source like 'extension%'; end if;
end $$;

create or replace function public.ext_export_my_data() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); me int;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  select ref into me from public.ext_user_refs where user_id = uid;
  return jsonb_build_object(
    'profile', (select to_jsonb(p) from public.ext_profiles p where p.id = uid),
    'settings', (select jsonb_build_object('doc', u.doc, 'stamps', u.stamps) from public.ext_user_settings u where u.user_id = uid),
    'watchlist', coalesce((select jsonb_agg(to_jsonb(w) order by w.created_at) from public.ext_watchlist w where w.user_id = uid), '[]'::jsonb),
    'alerts_sent', coalesce((select jsonb_agg(jsonb_build_object('product_key', a.product_key, 'sent_at', a.sent_at) order by a.sent_at desc) from public.ext_alert_log a where a.user_id = uid), '[]'::jsonb),
    'observation_count', (select count(*) from public.ext_prices o where o.user_ref = me),
    'observations', coalesce((select jsonb_agg(jsonb_build_object('product_key', k.product_key, 'site', split_part(k.product_key, ':', 1), 'price', x.price::numeric / 100, 'day', x.day) order by x.day desc)
                              from (select * from public.ext_prices where user_ref = me order by day desc limit 5000) x join public.ext_products k on k.id = x.product_id), '[]'::jsonb),
    'charts', coalesce((select jsonb_agg(jsonb_build_object('product_key', k.product_key, 'range_days', c.range_days, 'points', cardinality(c.days), 'captured_at', c.captured_at)) from public.ext_charts c join public.ext_products k on k.id = c.product_id where c.user_ref = me), '[]'::jsonb));
end $$;

create or replace function public.ext_purge_old_data() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a int; f int; t int; o int; c int; cutoff date := (now() at time zone 'UTC')::date - 400;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then raise exception 'service role only' using errcode = '42501'; end if;
  delete from public.ext_alert_log where sent_at < now() - interval '90 days'; get diagnostics a = row_count;
  delete from public.ext_feedback where created_at < now() - interval '1 year'; get diagnostics f = row_count;
  delete from public.ext_watchlist where deleted_at is not null and deleted_at < now() - interval '24 hours'; get diagnostics t = row_count;
  delete from public.ext_prices where day < cutoff; get diagnostics o = row_count;
  delete from public.ext_charts where captured_at < now() - interval '400 days'; get diagnostics c = row_count;
  delete from public.ext_products p where not exists (select 1 from public.ext_prices x where x.product_id = p.id) and not exists (select 1 from public.ext_charts y where y.product_id = p.id);
  if to_regclass('public.ext_price_observations_v1') is not null then execute 'delete from public.ext_price_observations_v1 where observed_day < $1' using cutoff; end if;
  if to_regclass('public.ext_chart_series_v1') is not null then execute 'delete from public.ext_chart_series_v1 where captured_at < now() - interval ''400 days'''; end if;
  return jsonb_build_object('alert_log', a, 'feedback', f, 'tombstones', t, 'observations', o, 'charts', c);
end $$;
revoke all on function public.ext_purge_old_data() from public, anon, authenticated;
grant execute on function public.ext_purge_old_data() to service_role;

do $do$ begin perform pg_notify('pgrst', 'reload schema'); exception when others then null; end $do$;
commit;
